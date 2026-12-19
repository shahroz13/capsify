# Capsify Marketing Website

Production-ready marketing website for **Capsify** (Windows offline AI caption desktop app), built with **Next.js (App Router)**, **TypeScript**, and **Tailwind CSS**, ready to deploy on **Vercel**.

## Setup & Local Development

1. **Install dependencies**:
   ```bash
   cd website
   npm install
   ```
2. **Configure environment variables**:
   Copy `.env.example` to `.env.local` and fill in your public URLs:
   ```bash
   cp .env.example .env.local
   ```
3. **Run development server**:
   ```bash
   npm run dev
   ```
4. **Lint, typecheck, and production build**:
   ```bash
   npm run lint
   npm run typecheck
   npm run build
   ```

## Environment Variables (All Public)

| Variable | Description |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Canonical production URL (e.g. `https://capsify.app`) |
| `NEXT_PUBLIC_SUPPORT_EMAIL` | Support email shown in footer, legal, and support pages |
| `NEXT_PUBLIC_CHECKOUT_LITE_URL` | Lemon Squeezy checkout URL for Lite ($19) |
| `NEXT_PUBLIC_CHECKOUT_PRO_URL` | Lemon Squeezy checkout URL for Pro ($39) |
| `NEXT_PUBLIC_DOWNLOAD_URL` | Direct GitHub Releases `.exe` installer download URL |
| `NEXT_PUBLIC_DEMO_VIDEO_URL` | Optional YouTube embed URL or `.mp4` URL for the demo player |
| `NEXT_PUBLIC_APP_VERSION` | Current app version (e.g. `1.0.0`) |
| `NEXT_PUBLIC_PORTAL_URL` | Lemon Squeezy customer portal URL (`https://app.lemonsqueezy.com/my-orders`) |
| `NEXT_PUBLIC_LAUNCH_OFFER` | Set `true` to show "Launch price" badge on pricing cards |
| `NEXT_PUBLIC_ENABLE_VERCEL_ANALYTICS` | Set `true` to enable Vercel Analytics |

*(Any empty checkout or download URL automatically renders a disabled **"Coming soon"** button instead of a broken link.)*

## Deploy on Vercel

1. Push the repository to GitHub.
2. In Vercel, import the project and set **Root Directory** to `website`.
3. Add all `NEXT_PUBLIC_*` environment variables in Vercel Project Settings.
4. Deploy!

## Before Going Live Checklist

- [ ] Fill in all `{{PLACEHOLDERS}}` in `src/app/privacy/page.tsx`, `src/app/terms/page.tsx`, `src/app/refund/page.tsx`, and `src/app/support/page.tsx`:
  - `{{EFFECTIVE_DATE}}`
  - `{{COUNTRY}}`
  - `{{REFUND_DAYS}}`
  - `{{REPLY_TIME}}`
- [ ] Set `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPPORT_EMAIL`, `NEXT_PUBLIC_DOWNLOAD_URL`, `NEXT_PUBLIC_CHECKOUT_LITE_URL`, `NEXT_PUBLIC_CHECKOUT_PRO_URL`, and `NEXT_PUBLIC_PORTAL_URL` in Vercel.
- [ ] Optionally set `NEXT_PUBLIC_DEMO_VIDEO_URL` and `NEXT_PUBLIC_ENABLE_VERCEL_ANALYTICS=true`.
- [ ] Test `/sitemap.xml`, `/robots.txt`, and `/opengraph-image` on your deployed domain.
