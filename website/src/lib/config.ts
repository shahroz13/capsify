export const SITE_CONFIG = {
  appName: 'Capsify',
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || 'https://capsify.app',
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL || 'support@capsify.app',
  checkoutLiteUrl: process.env.NEXT_PUBLIC_CHECKOUT_LITE_URL || '',
  checkoutProUrl: process.env.NEXT_PUBLIC_CHECKOUT_PRO_URL || '',
  downloadUrl: process.env.NEXT_PUBLIC_DOWNLOAD_URL || '',
  demoVideoUrl: process.env.NEXT_PUBLIC_DEMO_VIDEO_URL || '',
  appVersion: process.env.NEXT_PUBLIC_APP_VERSION || '1.0.0',
  portalUrl:
    process.env.NEXT_PUBLIC_PORTAL_URL || 'https://app.lemonsqueezy.com/my-orders',
  launchOffer: process.env.NEXT_PUBLIC_LAUNCH_OFFER === 'true',
  enableAnalytics: process.env.NEXT_PUBLIC_ENABLE_VERCEL_ANALYTICS === 'true',
  updatesNote: 'Free updates for v1.x',
} as const;
