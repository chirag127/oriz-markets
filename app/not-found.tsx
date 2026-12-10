import type { Metadata } from 'next';
import Link from 'next/link';
import { MARKET_TOOLS, toolHref } from '@/lib/tools';

export const metadata: Metadata = {
  title: 'Page not found | Oriz Markets',
  description: 'This page does not exist. Pick one of the free market tools instead.',
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <>
      <h1 className="text-3xl font-bold">Page not found</h1>
      <p className="mt-2 text-muted-foreground">This page does not exist. Try one of these tools:</p>
      <ul className="mt-6 grid gap-2 sm:grid-cols-2">
        {MARKET_TOOLS.map((t) => (
          <li key={t.slug}>
            <Link className="font-medium hover:underline" href={toolHref(t.slug)}>
              {t.name}
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
