import { JsonLd } from '@chirag127/seo';
import type { Metadata } from 'next';
import Link from 'next/link';
import { TOOL_ICONS } from '@/components/shell/icons';
import { MARKET_DISCLAIMER } from '@/components/shell/ToolPage';
import { absoluteMarketUrl, buildHomeJsonLd, buildMarketMetadata, SITE } from '@/lib/seo';
import { MARKET_GROUPS, MARKET_TOOLS, toolHref } from '@/lib/tools';

export const metadata: Metadata = buildMarketMetadata({
  title: 'Free Indian market tools in your browser',
  description: SITE.description ?? '',
  subpath: '/',
});

export default function HomePage() {
  const itemList = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Oriz market tools',
    itemListElement: MARKET_TOOLS.map((t, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: t.name,
      url: absoluteMarketUrl(toolHref(t.slug)),
    })),
  };
  return (
    <>
      <section className="space-y-3 py-4">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Free Indian market tools in your browser
        </h1>
        <p className="max-w-3xl text-lg text-muted-foreground">
          Market mood, Nifty valuation, a 2,000-stock screener, IPO grey market premiums, broker charges and
          portfolio math. No sign-up. Your numbers stay on your device.
        </p>
      </section>
      {MARKET_GROUPS.map((group) => (
        <section key={group.id} aria-labelledby={`g-${group.id}`} className="space-y-3">
          <div>
            <h2 id={`g-${group.id}`} className="text-xl font-semibold">
              {group.title}
            </h2>
            <p className="text-sm text-muted-foreground">{group.description}</p>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {MARKET_TOOLS.filter((t) => t.group === group.id).map((t) => {
              const Icon = TOOL_ICONS[t.icon];
              return (
                <li key={t.slug}>
                  <Link
                    href={toolHref(t.slug)}
                    className="flex h-full flex-col gap-2 rounded-xl border bg-card p-4 shadow-xs transition-colors hover:bg-muted"
                  >
                    <span className="flex items-center gap-2 font-semibold">
                      <span className="grid size-8 place-items-center rounded-md bg-muted">
                        <Icon className="size-4" aria-hidden="true" />
                      </span>
                      {t.shortName}
                    </span>
                    <span className="text-sm text-muted-foreground">{t.tagline}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      <p className="rounded-lg border bg-muted/40 p-3 text-sm text-muted-foreground">{MARKET_DISCLAIMER}</p>
      <JsonLd data={[...buildHomeJsonLd(), itemList]} />
    </>
  );
}
