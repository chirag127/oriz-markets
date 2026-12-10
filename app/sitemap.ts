import type { MetadataRoute } from 'next';
import { absoluteMarketUrl } from '@/lib/seo';
import { MARKET_TOOLS, toolHref } from '@/lib/tools';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  const paths = ['/', ...MARKET_TOOLS.map((t) => toolHref(t.slug)), '/privacy/'];
  return paths.map((p) => ({ url: absoluteMarketUrl(p), lastModified }));
}
