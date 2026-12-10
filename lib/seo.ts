import {
  type BreadcrumbItem,
  breadcrumbListJsonLd,
  buildMetadata,
  type FaqItem,
  faqPageJsonLd,
  type HowToStepInput,
  howToJsonLd,
  type JsonLdObject,
  type SiteConfig,
  serializeJsonLd,
  webApplicationJsonLd,
  webSiteJsonLd,
} from '@chirag127/seo';
import type { Metadata } from 'next';

export const BASE_PATH = '/markets';

export const SITE: SiteConfig = {
  name: 'Oriz Markets',
  url: 'https://oriz.in/markets/',
  tagline:
    'Free browser-only Indian market tools: MMI, Nifty Signal, Screener, IPO GMP, Brokers and Portfolio math.',
  description:
    'Free browser-only Indian stock market and mutual fund tools on oriz.in/markets: Market Mood Index, Nifty valuation signal, 2,000+ stock screener, IPO GMP tracker, 30-broker charge comparison, XIRR, MF overlap, expense ratio drag, rebalance and glossary.',
  locale: 'en_IN',
  defaultOgImage: 'favicon.svg',
  icons: {
    icon: [{ url: '/markets/favicon.svg', type: 'image/svg+xml' }],
  },
  manifest: 'manifest.webmanifest',
};

export interface Crumb {
  readonly label: string;
  readonly href: string;
}

export interface ToolSeoContent {
  readonly howToTitle: string;
  readonly steps: readonly { readonly title: string; readonly text: string }[];
  readonly faqs: readonly FaqItem[];
}

export function marketPath(subpath: string): string {
  const clean = subpath.startsWith('/') ? subpath : `/${subpath}`;
  if (clean === '/') return `${BASE_PATH}/`;
  const withSlash = clean.endsWith('/') ? clean : `${clean}/`;
  return `${BASE_PATH}${withSlash}`;
}

export function absoluteMarketUrl(subpath: string): string {
  return new URL(marketPath(subpath), 'https://oriz.in').href;
}

export function buildMarketMetadata(input: {
  readonly title: string;
  readonly description: string;
  readonly subpath: string;
  readonly noindex?: boolean;
  readonly keywords?: readonly string[];
}): Metadata {
  return buildMetadata({
    site: SITE,
    page: {
      title: input.title,
      description: input.description,
      path: marketPath(input.subpath),
      noindex: input.noindex,
      keywords: input.keywords,
    },
  });
}

export function buildToolJsonLd(input: {
  readonly name: string;
  readonly description: string;
  readonly subpath: string;
  readonly crumbs: readonly Crumb[];
  readonly seo: ToolSeoContent;
}): readonly JsonLdObject[] {
  const url = absoluteMarketUrl(input.subpath);
  const breadcrumbItems: BreadcrumbItem[] = input.crumbs.map((c) => ({
    name: c.label,
    url: c.href.startsWith('http') ? c.href : absoluteMarketUrl(c.href),
  }));
  const steps: HowToStepInput[] = input.seo.steps.map((s) => ({
    name: s.title,
    text: s.text,
  }));

  return [
    webApplicationJsonLd({
      name: `${input.name} — ${SITE.name}`,
      description: input.description,
      url,
      applicationCategory: 'FinanceApplication',
      operatingSystem: 'Any (Web Browser)',
      price: '0',
      priceCurrency: 'INR',
    }),
    howToJsonLd({
      name: input.seo.howToTitle,
      description: input.description,
      url,
      tools: [`${input.name} by Oriz`],
      steps,
    }),
    faqPageJsonLd(input.seo.faqs),
    breadcrumbListJsonLd(breadcrumbItems),
  ];
}

export function buildHomeJsonLd(): readonly JsonLdObject[] {
  return [
    webSiteJsonLd({
      name: SITE.name,
      url: SITE.url,
      description: SITE.description,
      inLanguage: 'en-IN',
    }),
  ];
}

export { serializeJsonLd };
