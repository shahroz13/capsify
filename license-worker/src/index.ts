export interface Env {
  LICENSES: KVNamespace;
  STRIPE_SECRET_KEY: string;
  STRIPE_WEBHOOK_SECRET: string;
  RESEND_API_KEY?: string;
  SUPPORT_EMAIL: string;
  FROM_EMAIL: string;
  STRIPE_PRICE_LITE?: string;
  STRIPE_PRICE_PRO?: string;
}

interface LicenseRecord {
  key: string;
  tier: 'lite' | 'pro';
  email: string;
  paymentIntentId: string;
  devices: string[];
  maxDevices: number;
  active: boolean;
  createdAt: string;
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    },
  });
}

function generateLicenseKey(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  const groups: string[] = [];
  for (let g = 0; g < 4; g++) {
    let chunk = '';
    for (let i = 0; i < 4; i++) {
      chunk += chars[bytes[g * 4 + i] % chars.length];
    }
    groups.push(chunk);
  }
  return `CAPS-${groups.join('-')}`;
}

async function verifyStripeSignature(
  payload: string,
  sigHeader: string | null,
  secret: string
): Promise<boolean> {
  if (!sigHeader || !secret) return false;
  const parts = Object.fromEntries(
    sigHeader.split(',').map((kv) => {
      const [k, v] = kv.split('=');
      return [k?.trim(), v?.trim()];
    })
  );
  const timestamp = parts.t;
  const v1 = parts.v1;
  if (!timestamp || !v1) return false;

  const signedPayload = `${timestamp}.${payload}`;
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuf = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(signedPayload));
  const expected = Array.from(new Uint8Array(sigBuf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

  if (expected.length !== v1.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) {
    diff |= expected.charCodeAt(i) ^ v1.charCodeAt(i);
  }
  return diff === 0;
}

async function detectTierFromSession(
  session: {
    id: string;
    amount_total?: number;
    metadata?: Record<string, string>;
  },
  env: Env
): Promise<'lite' | 'pro'> {
  if (session.metadata?.plan === 'lite' || session.metadata?.plan === 'pro') {
    return session.metadata.plan;
  }

  if (env.STRIPE_SECRET_KEY && (env.STRIPE_PRICE_LITE || env.STRIPE_PRICE_PRO)) {
    try {
      const res = await fetch(
        `https://api.stripe.com/v1/checkout/sessions/${session.id}/line_items?limit=1`,
        {
          headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}` },
        }
      );
      if (res.ok) {
        const data = (await res.json()) as {
          data?: Array<{ price?: { id?: string } }>;
        };
        const priceId = data.data?.[0]?.price?.id;
        if (priceId && env.STRIPE_PRICE_LITE && priceId === env.STRIPE_PRICE_LITE) {
          return 'lite';
        }
        if (priceId && env.STRIPE_PRICE_PRO && priceId === env.STRIPE_PRICE_PRO) {
          return 'pro';
        }
      }
    } catch {
      // Fall through to amount_total check
    }
  }

  // Fallback by price in cents ($19 = 1900, $39 = 3900)
  if (session.amount_total !== undefined && session.amount_total <= 2500) {
    return 'lite';
  }
  return 'pro';
}

async function sendLicenseEmail(
  env: Env,
  toEmail: string,
  licenseKey: string,
  tier: 'lite' | 'pro'
): Promise<void> {
  if (!env.RESEND_API_KEY || !toEmail) return;
  await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: env.FROM_EMAIL,
      to: [toEmail],
      subject: `Your Capsify ${tier.toUpperCase()} License Key`,
      html: `
        <div style="font-family:sans-serif;max-width:520px;margin:0 auto;padding:24px;">
          <h2>Thanks for purchasing Capsify ${tier.toUpperCase()}!</h2>
          <p>Here is your license key (valid on up to 2 Windows PCs):</p>
          <p style="font-size:20px;font-weight:bold;letter-spacing:1px;background:#f4f4f5;padding:14px;border-radius:8px;text-align:center;">
            ${licenseKey}
          </p>
          <p><strong>How to activate:</strong> Open Capsify &rarr; Settings &rarr; License &amp; Activation &rarr; paste your key and click Activate.</p>
          <p style="color:#71717a;font-size:12px;">Need help? Reply to ${env.SUPPORT_EMAIL}</p>
        </div>
      `,
    }),
  });
}

async function handleStripeWebhook(request: Request, env: Env): Promise<Response> {
  const rawBody = await request.text();
  const sig = request.headers.get('Stripe-Signature');
  const valid = await verifyStripeSignature(rawBody, sig, env.STRIPE_WEBHOOK_SECRET);
  if (!valid) {
    return json({ error: 'Invalid Stripe signature' }, 400);
  }

  const event = JSON.parse(rawBody) as {
    type: string;
    data: {
      object: {
        id: string;
        customer_details?: { email?: string };
        customer_email?: string;
        payment_intent?: string;
        amount_total?: number;
        metadata?: Record<string, string>;
      };
    };
  };

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    const email = (
      session.customer_details?.email ||
      session.customer_email ||
      ''
    ).toLowerCase();
    const paymentIntentId = String(session.payment_intent || session.id);

    // Idempotency check if webhook is retried by Stripe
    const existingKey = await env.LICENSES.get(`pi:${paymentIntentId}`);
    if (existingKey) {
      return json({ received: true, key: existingKey });
    }

    const tier = await detectTierFromSession(session, env);
    const key = generateLicenseKey();
    const record: LicenseRecord = {
      key,
      tier,
      email,
      paymentIntentId,
      devices: [],
      maxDevices: 2,
      active: true,
      createdAt: new Date().toISOString(),
    };

    await env.LICENSES.put(`key:${key}`, JSON.stringify(record));
    await env.LICENSES.put(`pi:${paymentIntentId}`, key);
    if (email) {
      const prevRaw = await env.LICENSES.get(`email:${email}`);
      const prevKeys: string[] = prevRaw ? (JSON.parse(prevRaw) as string[]) : [];
      if (!prevKeys.includes(key)) {
        prevKeys.push(key);
        await env.LICENSES.put(`email:${email}`, JSON.stringify(prevKeys));
      }
      await sendLicenseEmail(env, email, key, tier);
    }
    return json({ received: true, key, tier });
  }

  if (event.type === 'charge.refunded') {
    const charge = event.data.object;
    const pi = String(charge.payment_intent || '');
    if (pi) {
      const key = await env.LICENSES.get(`pi:${pi}`);
      if (key) {
        const raw = await env.LICENSES.get(`key:${key}`);
        if (raw) {
          const record = JSON.parse(raw) as LicenseRecord;
          record.active = false;
          await env.LICENSES.put(`key:${key}`, JSON.stringify(record));
        }
      }
    }
    return json({ received: true });
  }

  return json({ received: true });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return json({ ok: true });
    }

    const url = new URL(request.url);
    const path = url.pathname;

    if (request.method === 'GET' && path === '/health') {
      return json({ ok: true, service: 'capsify-license-worker' });
    }

    if (request.method === 'POST' && path === '/webhook/stripe') {
      return handleStripeWebhook(request, env);
    }

    if (request.method === 'POST' && path === '/v1/licenses/activate') {
      const body = (await request.json().catch(() => ({}))) as {
        license_key?: string;
        machine_id?: string;
      };
      const key = (body.license_key || '').trim().toUpperCase();
      const machineId = (body.machine_id || '').trim();
      if (!key || !machineId) {
        return json({ valid: false, error: 'Missing license_key or machine_id' }, 400);
      }

      const raw = await env.LICENSES.get(`key:${key}`);
      if (!raw) {
        return json({ valid: false, error: 'License key not found.' }, 404);
      }
      const record = JSON.parse(raw) as LicenseRecord;
      if (!record.active) {
        return json({ valid: false, error: 'This license key has been refunded or revoked.' }, 403);
      }

      if (!record.devices.includes(machineId)) {
        if (record.devices.length >= record.maxDevices) {
          return json(
            {
              valid: false,
              limit_reached: true,
              error: `Device limit reached. Deactivate an old device or contact support at ${env.SUPPORT_EMAIL}.`,
            },
            403
          );
        }
        record.devices.push(machineId);
        await env.LICENSES.put(`key:${key}`, JSON.stringify(record));
      }

      return json({
        valid: true,
        tier: record.tier,
        email: record.email,
        instance_id: machineId,
      });
    }

    if (request.method === 'POST' && path === '/v1/licenses/validate') {
      const body = (await request.json().catch(() => ({}))) as {
        license_key?: string;
        instance_id?: string;
      };
      const key = (body.license_key || '').trim().toUpperCase();
      const instanceId = (body.instance_id || '').trim();
      if (!key || !instanceId) {
        return json({ valid: false, error: 'Missing license_key or instance_id' }, 400);
      }

      const raw = await env.LICENSES.get(`key:${key}`);
      if (!raw) return json({ valid: false, error: 'License not found.' }, 404);

      const record = JSON.parse(raw) as LicenseRecord;
      if (!record.active) {
        return json({ valid: false, error: 'License has been refunded or revoked.' }, 403);
      }
      if (!record.devices.includes(instanceId)) {
        return json({ valid: false, error: 'Device is no longer activated.' }, 403);
      }

      return json({
        valid: true,
        tier: record.tier,
        email: record.email,
        instance_id: instanceId,
      });
    }

    if (request.method === 'POST' && path === '/v1/licenses/deactivate') {
      const body = (await request.json().catch(() => ({}))) as {
        license_key?: string;
        instance_id?: string;
      };
      const key = (body.license_key || '').trim().toUpperCase();
      const instanceId = (body.instance_id || '').trim();
      if (!key || !instanceId) {
        return json({ deactivated: false, error: 'Missing license_key or instance_id' }, 400);
      }

      const raw = await env.LICENSES.get(`key:${key}`);
      if (!raw) return json({ deactivated: true });

      const record = JSON.parse(raw) as LicenseRecord;
      record.devices = record.devices.filter((d) => d !== instanceId);
      await env.LICENSES.put(`key:${key}`, JSON.stringify(record));
      return json({ deactivated: true });
    }

    if (request.method === 'POST' && path === '/v1/licenses/resend') {
      const body = (await request.json().catch(() => ({}))) as { email?: string };
      const email = (body.email || '').trim().toLowerCase();
      if (!email) return json({ ok: false, error: 'Email is required' }, 400);

      const prevRaw = await env.LICENSES.get(`email:${email}`);
      if (prevRaw) {
        const keys = JSON.parse(prevRaw) as string[];
        for (const k of keys) {
          const recRaw = await env.LICENSES.get(`key:${k}`);
          if (recRaw) {
            const rec = JSON.parse(recRaw) as LicenseRecord;
            if (rec.active) {
              await sendLicenseEmail(env, email, rec.key, rec.tier);
            }
          }
        }
      }
      return json({
        ok: true,
        message: 'If an active license exists for that email, we have re-sent it.',
      });
    }

    return json({ error: 'Not found' }, 404);
  },
};
