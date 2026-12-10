// Server component: builds the sidebar from lib/tools.ts at build time. Header, sidebar, drawer and footer come
// from @chirag127/layout (oriz-kit). Nothing in the shell is sticky.
import type { NavGroup, SiteNav } from '@chirag127/layout';
import type { ReactNode } from 'react';
import { MARKET_GROUPS, MARKET_TOOLS, toolHref } from '@/lib/tools';
import { TOOL_ICONS } from './icons';
import { MarketsShell } from './MarketsShell';

const groups: NavGroup[] = MARKET_GROUPS.map((group) => ({
  title: group.title,
  defaultOpen: group.defaultOpen,
  items: MARKET_TOOLS.filter((tool) => tool.group === group.id).map((tool) => {
    const Icon = TOOL_ICONS[tool.icon];
    return { title: tool.shortName, href: toolHref(tool.slug), icon: <Icon aria-hidden="true" /> };
  }),
}));

const NAV: SiteNav = {
  label: 'Market tools',
  items: [{ title: 'All market tools', href: '/' }],
  groups,
  bottomItems: [
    { title: 'Privacy', href: '/privacy/' },
    { title: 'AI settings', href: 'https://oriz.in/settings/' },
  ],
};

const BRAND_ICON = (
  <span
    className="grid size-7 place-items-center rounded-md bg-primary text-[10px] font-bold text-primary-foreground"
    aria-hidden="true"
  >
    MKT
  </span>
);

export function SiteShell({ children }: { readonly children: ReactNode }) {
  const year = new Date().getFullYear();
  return (
    <MarketsShell
      nav={NAV}
      brandIcon={BRAND_ICON}
      footer={{
        brandName: 'Oriz Markets',
        tagline:
          'Free Indian stock market and mutual fund tools that run in your browser. Educational only, not investment advice.',
        columns: MARKET_GROUPS.map((group) => ({
          title: group.title,
          items: MARKET_TOOLS.filter((t) => t.group === group.id).map((t) => ({
            title: t.shortName,
            href: toolHref(t.slug),
          })),
        })).concat([
          {
            title: 'More',
            items: [
              { title: 'Privacy policy', href: '/privacy/' },
              { title: 'Oriz home', href: 'https://oriz.in/' },
              { title: 'Source code (MIT)', href: 'https://github.com/chirag127/oriz-markets' },
            ],
          },
        ]),
        bottom: `© ${year} Oriz by Chirag Singhal. Not SEBI-registered investment advice.`,
      }}
    >
      {children}
    </MarketsShell>
  );
}
