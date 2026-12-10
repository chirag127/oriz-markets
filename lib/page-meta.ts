import type { Metadata } from 'next';
import { buildMarketMetadata } from './seo';
import { getMarketTool, toolHref } from './tools';

export function toolMetadata(slug: string): Metadata {
  const tool = getMarketTool(slug);
  return buildMarketMetadata({
    title: tool.name,
    description: tool.description,
    subpath: toolHref(slug),
    keywords: tool.keywords,
  });
}
