import type { MetadataRoute } from 'next';
import { SITE_CONFIG } from '@/lib/config';

export default function sitemap(): MetadataRoute.Sitemap {
  const base = SITE_CONFIG.siteUrl.replace(/\/$/, '');
  const routes = ['', '/download', '/pricing', '/faq', '/privacy', '/terms', '/refund', '/support'];
  const now = new Date();
  return routes.map((route) => ({
    url: `${base}${route}`,
    lastModified: now,
    changeFrequency: route === '' ? 'weekly' : 'monthly',
    priority: route === '' ? 1 : route === '/download' || route === '/pricing' ? 0.9 : 0.6,
  }));
}
