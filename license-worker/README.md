# Capsify License Worker (Stripe + Cloudflare Workers + KV)

Zero-cost serverless license backend for Capsify using **Stripe Payment Links**, **Cloudflare Workers**, **Cloudflare KV**, and **Resend** (for emailing license keys).

## Endpoints
- `POST /webhook/stripe` — Listens for `checkout.session.completed` (generates `CAPS-XXXX-XXXX-XXXX-XXXX`, stores in KV, emails key) and `charge.refunded` (revokes key).
- `POST /v1/licenses/activate` — Activates a key on a machine (max 2 devices).
- `POST /v1/licenses/validate` — Validates an existing activation.
- `POST /v1/licenses/deactivate` — Frees a device slot.
- `POST /v1/licenses/resend` — Re-sends active keys to a customer's email.

## Deploy
1. `cd license-worker && npm install`
2. `npx wrangler login`
3. `npx wrangler kv namespace create LICENSES` → paste the returned `id` into `wrangler.toml`.
4. Set secrets:
   ```bash
   npx wrangler secret put STRIPE_SECRET_KEY
   npx wrangler secret put STRIPE_WEBHOOK_SECRET
   npx wrangler secret put RESEND_API_KEY
   ```
5. `npx wrangler deploy`
