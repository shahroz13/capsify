import Store from 'electron-store';
import crypto from 'crypto';
import { app, safeStorage } from 'electron';
import { machineIdSync } from 'node-machine-id';
import { LicenseState, LicenseTier } from '../../shared/types';
import log from '../utils/logger';

const OFFLINE_GRACE_DAYS = 7;
const FREE_EXPORTS_LIMIT = 3;
const LICENSE_SCHEMA_VERSION = 1;

const DEV_TEST_KEYS: Record<string, LicenseTier> = {
  'CAPS-TEST-LITE-0000-0000': 'lite',
  'CAPS-TEST-PRO0-0000-0000': 'pro',
};

export function isDevMode(): boolean {
  return !app.isPackaged && process.env.CAPSIFY_DEV === '1';
}

export function isMockLicenseMode(): boolean {
  return !app.isPackaged && process.env.CAPSIFY_MOCK_LICENSE === '1';
}

function getSupportEmail(): string {
  return process.env.CAPSIFY_SUPPORT_EMAIL || 'support@capsify.app';
}

const DEFAULT_LICENSE_WORKER_URL = 'https://capsify-license-worker.shahroz76900.workers.dev';

function getPortalUrl(): string {
  return (
    process.env.CAPSIFY_PORTAL_URL ||
    'https://billing.stripe.com/p/login/test_00w00l7Uh2Qo8p98iu3AY00'
  );
}

interface EncryptedLicensePayload {
  tier: LicenseTier;
  email: string | null;
  licenseKey: string | null;
  instanceId: string | null;
  activatedAt: string | null;
  lastVerifiedAt: string | null;
  offlineGraceUntil: string | null;
}

interface StoredLicenseRecord {
  schemaVersion: number;
  encryptedBlob: string | null; // base64 from safeStorage
  freeExportsUsed: number;
}

const store = new Store<{ license: StoredLicenseRecord }>({
  name: 'capsify-license',
  defaults: {
    license: {
      schemaVersion: LICENSE_SCHEMA_VERSION,
      encryptedBlob: null,
      freeExportsUsed: 0,
    },
  },
});

const EMPTY_PAYLOAD: EncryptedLicensePayload = {
  tier: 'free',
  email: null,
  licenseKey: null,
  instanceId: null,
  activatedAt: null,
  lastVerifiedAt: null,
  offlineGraceUntil: null,
};

function encodePayload(payload: EncryptedLicensePayload): string | null {
  const json = JSON.stringify(payload);
  if (safeStorage.isEncryptionAvailable()) {
    return safeStorage.encryptString(json).toString('base64');
  }
  // Fallback obfuscation only if OS keychain is unavailable in headless environments
  return `plain:${Buffer.from(json, 'utf-8').toString('base64')}`;
}

function decodePayload(blob: string | null): EncryptedLicensePayload {
  if (!blob) return { ...EMPTY_PAYLOAD };
  try {
    if (blob.startsWith('plain:')) {
      const json = Buffer.from(blob.slice(6), 'base64').toString('utf-8');
      return { ...EMPTY_PAYLOAD, ...(JSON.parse(json) as Partial<EncryptedLicensePayload>) };
    }
    if (safeStorage.isEncryptionAvailable()) {
      const buf = Buffer.from(blob, 'base64');
      const json = safeStorage.decryptString(buf);
      return { ...EMPTY_PAYLOAD, ...(JSON.parse(json) as Partial<EncryptedLicensePayload>) };
    }
  } catch (err) {
    log.warn('Failed to decrypt stored license payload:', err);
  }
  return { ...EMPTY_PAYLOAD };
}

function readStoredLicense(): { record: StoredLicenseRecord; payload: EncryptedLicensePayload } {
  const record = store.get('license');
  return {
    record,
    payload: decodePayload(record.encryptedBlob),
  };
}

function writeStoredLicense(payload: EncryptedLicensePayload, freeExportsUsed?: number): void {
  const current = store.get('license');
  store.set('license', {
    schemaVersion: LICENSE_SCHEMA_VERSION,
    encryptedBlob: encodePayload(payload),
    freeExportsUsed: freeExportsUsed ?? current.freeExportsUsed,
  });
}

let cachedMachineHash: string | null = null;

export function getMachineIdHash(): string {
  if (cachedMachineHash) return cachedMachineHash;
  try {
    const rawId = machineIdSync(true);
    cachedMachineHash = crypto.createHash('sha256').update(rawId).digest('hex');
  } catch {
    cachedMachineHash = crypto
      .createHash('sha256')
      .update(`${process.env.COMPUTERNAME || 'win'}-${process.env.USERNAME || 'user'}`)
      .digest('hex');
  }
  return cachedMachineHash;
}

function maskKey(key: string | null): string | null {
  if (!key) return null;
  if (key.length <= 8) return '****';
  return `${key.slice(0, 4)}••••••••${key.slice(-4)}`;
}

function addDaysIso(date: Date, days: number): string {
  const copy = new Date(date.getTime());
  copy.setDate(copy.getDate() + days);
  return copy.toISOString();
}

export interface ProviderResult {
  ok: boolean;
  reachable: boolean;
  tier?: LicenseTier;
  email?: string | null;
  instanceId?: string | null;
  error?: string;
}

export interface LicenseProvider {
  name: string;
  activate(key: string, machineHash: string): Promise<ProviderResult>;
  validate(key: string, instanceId: string): Promise<ProviderResult>;
  deactivate(key: string, instanceId: string): Promise<ProviderResult>;
}

interface LemonSqueezyResponse {
  activated?: boolean;
  valid?: boolean;
  deactivated?: boolean;
  error?: string | null;
  license_key?: {
    status?: string;
    activation_limit?: number;
    activation_usage?: number;
  };
  instance?: {
    id?: string;
    name?: string;
  };
  meta?: {
    product_id?: number;
    variant_id?: number;
  };
}

function mapLemonSqueezyTier(meta?: { product_id?: number; variant_id?: number }): {
  tier?: LicenseTier;
  error?: string;
} {
  const expectedProduct = process.env.CAPSIFY_LS_PRODUCT_ID;
  const liteVariant = process.env.CAPSIFY_LS_VARIANT_LITE;
  const proVariant = process.env.CAPSIFY_LS_VARIANT_PRO;

  if (expectedProduct && expectedProduct !== '000000' && meta?.product_id !== undefined) {
    if (String(meta.product_id) !== String(expectedProduct)) {
      return { error: 'License key does not belong to Capsify.' };
    }
  }

  const vId = meta?.variant_id !== undefined ? String(meta.variant_id) : '';
  if (liteVariant && vId === String(liteVariant)) return { tier: 'lite' };
  if (proVariant && vId === String(proVariant)) return { tier: 'pro' };
  return { tier: 'pro' };
}

async function postFormUrlEncoded(
  url: string,
  params: Record<string, string>,
  timeoutMs = 10000
): Promise<{ status: number; data: LemonSqueezyResponse }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const body = new URLSearchParams(params).toString();
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json',
      },
      body,
      signal: controller.signal,
    });
    const data = (await res.json().catch(() => ({}))) as LemonSqueezyResponse;
    return { status: res.status, data };
  } finally {
    clearTimeout(timer);
  }
}

class LemonSqueezyProvider implements LicenseProvider {
  name = 'LemonSqueezy';

  async activate(key: string, machineHash: string): Promise<ProviderResult> {
    try {
      const { status, data } = await postFormUrlEncoded(
        'https://api.lemonsqueezy.com/v1/licenses/activate',
        { license_key: key, instance_name: machineHash }
      );

      const errText = data.error || '';
      if (
        errText.toLowerCase().includes('activation limit') ||
        (data.license_key &&
          data.license_key.activation_limit !== undefined &&
          data.license_key.activation_usage !== undefined &&
          data.license_key.activation_usage >= data.license_key.activation_limit &&
          !data.activated)
      ) {
        return {
          ok: false,
          reachable: true,
          error: `Device limit reached. Deactivate an old device or contact support at ${getSupportEmail()}.`,
        };
      }

      if (status >= 400 || !data.activated) {
        return {
          ok: false,
          reachable: true,
          error: data.error || 'License key is invalid or inactive.',
        };
      }

      const mapped = mapLemonSqueezyTier(data.meta);
      if (mapped.error) {
        return { ok: false, reachable: true, error: mapped.error };
      }

      return {
        ok: true,
        reachable: true,
        tier: mapped.tier || 'pro',
        instanceId: data.instance?.id || machineHash,
      };
    } catch (err) {
      log.warn('LemonSqueezy activate unreachable:', err);
      return { ok: false, reachable: false, error: 'Could not reach Lemon Squeezy license API.' };
    }
  }

  async validate(key: string, instanceId: string): Promise<ProviderResult> {
    try {
      const { status, data } = await postFormUrlEncoded(
        'https://api.lemonsqueezy.com/v1/licenses/validate',
        { license_key: key, instance_id: instanceId },
        6000
      );
      if (status >= 400 || !data.valid) {
        return {
          ok: false,
          reachable: true,
          error: data.error || 'License is no longer valid.',
        };
      }
      const mapped = mapLemonSqueezyTier(data.meta);
      if (mapped.error) {
        return { ok: false, reachable: true, error: mapped.error };
      }
      return {
        ok: true,
        reachable: true,
        tier: mapped.tier || 'pro',
        instanceId: data.instance?.id || instanceId,
      };
    } catch (err) {
      log.warn('LemonSqueezy validate unreachable:', err);
      return { ok: false, reachable: false, error: 'Offline' };
    }
  }

  async deactivate(key: string, instanceId: string): Promise<ProviderResult> {
    try {
      const { status, data } = await postFormUrlEncoded(
        'https://api.lemonsqueezy.com/v1/licenses/deactivate',
        { license_key: key, instance_id: instanceId },
        6000
      );
      if (status >= 400 && !data.deactivated) {
        return { ok: false, reachable: true, error: data.error || 'Deactivation failed.' };
      }
      return { ok: true, reachable: true };
    } catch {
      return { ok: false, reachable: false, error: 'Offline during deactivation.' };
    }
  }
}

class StripeWorkerProvider implements LicenseProvider {
  name = 'StripeWorker';

  private getBaseUrl(): string | null {
    const raw = (process.env.CAPSIFY_LICENSE_API_URL || DEFAULT_LICENSE_WORKER_URL).trim();
    if (!raw) return null;
    return raw.replace(/\/+$/, '').replace(/\/v1\/licenses\/(activate|validate|deactivate)$/, '');
  }

  async activate(key: string, machineHash: string): Promise<ProviderResult> {
    const baseUrl = this.getBaseUrl();
    if (!baseUrl) return { ok: false, reachable: false, error: 'License worker URL not configured.' };
    try {
      const res = await fetch(`${baseUrl}/v1/licenses/activate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ license_key: key, machine_id: machineHash }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        valid?: boolean;
        tier?: LicenseTier;
        email?: string | null;
        instance_id?: string;
        error?: string;
      };
      if (!res.ok || !data.valid) {
        return {
          ok: false,
          reachable: true,
          error: data.error || 'License key is invalid or inactive.',
        };
      }
      return {
        ok: true,
        reachable: true,
        tier: data.tier || 'pro',
        email: data.email || null,
        instanceId: data.instance_id || machineHash,
      };
    } catch {
      return { ok: false, reachable: false, error: 'License server unreachable.' };
    }
  }

  async validate(key: string, instanceId: string): Promise<ProviderResult> {
    const baseUrl = this.getBaseUrl();
    if (!baseUrl) return { ok: false, reachable: false };
    try {
      const res = await fetch(`${baseUrl}/v1/licenses/validate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ license_key: key, instance_id: instanceId }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        valid?: boolean;
        tier?: LicenseTier;
        email?: string | null;
        instance_id?: string;
        error?: string;
      };
      if (!res.ok || !data.valid) {
        return {
          ok: false,
          reachable: true,
          error: data.error || 'License is no longer valid.',
        };
      }
      return {
        ok: true,
        reachable: true,
        tier: data.tier || 'pro',
        email: data.email || null,
        instanceId: data.instance_id || instanceId,
      };
    } catch {
      return { ok: false, reachable: false, error: 'Offline' };
    }
  }

  async deactivate(key: string, instanceId: string): Promise<ProviderResult> {
    const baseUrl = this.getBaseUrl();
    if (!baseUrl) return { ok: false, reachable: false };
    try {
      await fetch(`${baseUrl}/v1/licenses/deactivate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ license_key: key, instance_id: instanceId }),
      });
      return { ok: true, reachable: true };
    } catch {
      return { ok: false, reachable: false };
    }
  }
}

class MockLicenseProvider implements LicenseProvider {
  name = 'MockProvider';

  async activate(key: string, machineHash: string): Promise<ProviderResult> {
    const upper = key.toUpperCase();
    if (upper.startsWith('MOCK-LIMIT')) {
      return {
        ok: false,
        reachable: true,
        error: `Device limit reached. Deactivate an old device or contact support at ${getSupportEmail()}.`,
      };
    }
    if (upper.startsWith('MOCK-REFUND') || upper.startsWith('MOCK-INVALID')) {
      return {
        ok: false,
        reachable: true,
        error: 'This license key has been refunded or revoked.',
      };
    }
    const tier: LicenseTier = upper.startsWith('MOCK-LITE') ? 'lite' : 'pro';
    return {
      ok: true,
      reachable: true,
      tier,
      instanceId: `mock-inst-${machineHash.slice(0, 8)}`,
    };
  }

  async validate(key: string, instanceId: string): Promise<ProviderResult> {
    const upper = key.toUpperCase();
    if (upper.startsWith('MOCK-REFUND')) {
      return { ok: false, reachable: true, error: 'License refunded.' };
    }
    const tier: LicenseTier = upper.startsWith('MOCK-LITE') ? 'lite' : 'pro';
    return { ok: true, reachable: true, tier, instanceId };
  }

  async deactivate(): Promise<ProviderResult> {
    return { ok: true, reachable: true };
  }
}

function getProviders(): LicenseProvider[] {
  if (isMockLicenseMode()) {
    return [new MockLicenseProvider()];
  }
  return [new StripeWorkerProvider(), new LemonSqueezyProvider()];
}

export function getLicenseState(): LicenseState {
  const { record, payload } = readStoredLicense();
  const now = new Date();
  let isGraceExpired = false;
  let graceWarning: string | null = null;
  let effectiveTier: LicenseTier = payload.tier;

  if (payload.tier !== 'free' && payload.offlineGraceUntil) {
    const graceDate = new Date(payload.offlineGraceUntil);
    if (now > graceDate) {
      isGraceExpired = true;
      effectiveTier = 'free';
      graceWarning = 'Please reconnect to verify your license';
    }
  }

  return {
    tier: effectiveTier,
    email: payload.email || null,
    maskedKey: maskKey(payload.licenseKey),
    rawKeyForCopy: payload.licenseKey,
    instanceId: payload.instanceId,
    activatedAt: payload.activatedAt,
    lastVerifiedAt: payload.lastVerifiedAt,
    offlineGraceUntil: payload.offlineGraceUntil,
    machineIdHash: getMachineIdHash(),
    freeExportsUsed: record.freeExportsUsed,
    freeExportsLimit: FREE_EXPORTS_LIMIT,
    isGraceExpired,
    graceWarning,
    isDevMode: isDevMode(),
    isMockMode: isMockLicenseMode(),
    portalUrl: getPortalUrl(),
    supportEmail: getSupportEmail(),
  };
}

export function incrementFreeExportsUsed(): LicenseState {
  const { record, payload } = readStoredLicense();
  writeStoredLicense(payload, record.freeExportsUsed + 1);
  return getLicenseState();
}

export function resetFreeTrialCounter(): LicenseState {
  if (!isDevMode()) {
    return getLicenseState();
  }
  const { payload } = readStoredLicense();
  writeStoredLicense(payload, 0);
  return getLicenseState();
}

export async function activateLicense(rawKey: string): Promise<{
  success: boolean;
  state: LicenseState;
  message: string;
}> {
  const key = rawKey.trim();
  if (!key) {
    return {
      success: false,
      state: getLicenseState(),
      message: 'Please enter a license key.',
    };
  }

  const now = new Date();
  const upperKey = key.toUpperCase();
  if (isDevMode() && DEV_TEST_KEYS[upperKey]) {
    const devTier = DEV_TEST_KEYS[upperKey];
    writeStoredLicense({
      tier: devTier,
      email: 'dev@capsify.app',
      licenseKey: upperKey,
      instanceId: `dev-${getMachineIdHash().slice(0, 8)}`,
      activatedAt: now.toISOString(),
      lastVerifiedAt: now.toISOString(),
      offlineGraceUntil: addDaysIso(now, OFFLINE_GRACE_DAYS),
    });
    return {
      success: true,
      state: getLicenseState(),
      message: `[DEV MODE] Activated ${devTier.toUpperCase()} test license locally.`,
    };
  }

  const machineHash = getMachineIdHash();
  const { payload: existing } = readStoredLicense();
  const providers = getProviders();

  // Same-machine reinstall check: reuse existing instance if already stored for this key
  if (existing.licenseKey === key && existing.instanceId) {
    for (const provider of providers) {
      const val = await provider.validate(key, existing.instanceId);
      if (val.reachable && val.ok && val.tier) {
        writeStoredLicense({
          tier: val.tier,
          email: val.email ?? existing.email ?? null,
          licenseKey: key,
          instanceId: val.instanceId || existing.instanceId,
          activatedAt: existing.activatedAt || now.toISOString(),
          lastVerifiedAt: now.toISOString(),
          offlineGraceUntil: addDaysIso(now, OFFLINE_GRACE_DAYS),
        });
        return {
          success: true,
          state: getLicenseState(),
          message: `Re-verified existing ${val.tier.toUpperCase()} activation on this device.`,
        };
      }
      if (val.reachable && !val.ok) break;
    }
  }

  let lastError = 'Could not reach license server. Check your internet connection.';
  for (const provider of providers) {
    const res = await provider.activate(key, machineHash);
    if (res.reachable && res.ok && res.tier) {
      writeStoredLicense({
        tier: res.tier,
        email: res.email ?? null,
        licenseKey: key,
        instanceId: res.instanceId || machineHash,
        activatedAt: now.toISOString(),
        lastVerifiedAt: now.toISOString(),
        offlineGraceUntil: addDaysIso(now, OFFLINE_GRACE_DAYS),
      });
      return {
        success: true,
        state: getLicenseState(),
        message: `Activated ${res.tier.toUpperCase()} license on this device.`,
      };
    }
    if (res.reachable && !res.ok) {
      return {
        success: false,
        state: getLicenseState(),
        message: res.error || 'License activation failed.',
      };
    }
    if (res.error) lastError = res.error;
  }

  return {
    success: false,
    state: getLicenseState(),
    message: lastError,
  };
}

export async function refreshLicenseIfOnline(force = false): Promise<LicenseState> {
  const { payload } = readStoredLicense();
  if (payload.tier === 'free' || !payload.licenseKey) {
    return getLicenseState();
  }
  if (isDevMode() && DEV_TEST_KEYS[payload.licenseKey.toUpperCase()]) {
    return getLicenseState();
  }

  // Silently re-verify every 7 days (or when forced)
  if (!force && payload.lastVerifiedAt) {
    const lastMs = new Date(payload.lastVerifiedAt).getTime();
    const sevenDaysMs = OFFLINE_GRACE_DAYS * 24 * 60 * 60 * 1000;
    if (Date.now() - lastMs < sevenDaysMs) {
      return getLicenseState();
    }
  }

  const providers = getProviders();
  const instanceId = payload.instanceId || getMachineIdHash();

  for (const provider of providers) {
    const res = await provider.validate(payload.licenseKey, instanceId);
    if (res.reachable && res.ok && res.tier) {
      const now = new Date();
      writeStoredLicense({
        ...payload,
        tier: res.tier,
        email: res.email ?? payload.email ?? null,
        instanceId: res.instanceId || instanceId,
        lastVerifiedAt: now.toISOString(),
        offlineGraceUntil: addDaysIso(now, OFFLINE_GRACE_DAYS),
      });
      return getLicenseState();
    }
    if (res.reachable && !res.ok) {
      // License revoked or refunded — revert tier to free without deleting user projects or exports
      writeStoredLicense({ ...EMPTY_PAYLOAD });
      return getLicenseState();
    }
  }

  return getLicenseState();
}

export async function deactivateLicense(): Promise<{
  success: boolean;
  state: LicenseState;
  message: string;
}> {
  const { payload } = readStoredLicense();
  if (payload.licenseKey && payload.instanceId && !(isDevMode() && DEV_TEST_KEYS[payload.licenseKey.toUpperCase()])) {
    const providers = getProviders();
    for (const provider of providers) {
      const res = await provider.deactivate(payload.licenseKey, payload.instanceId);
      if (res.reachable) break;
    }
  }

  writeStoredLicense({ ...EMPTY_PAYLOAD });
  return {
    success: true,
    state: getLicenseState(),
    message: 'License deactivated on this device.',
  };
}
