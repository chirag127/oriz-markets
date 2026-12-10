import type { Metadata } from 'next';
import { buildMarketMetadata } from '@/lib/seo';

export const metadata: Metadata = buildMarketMetadata({
  title: 'Privacy',
  description: 'How Oriz Markets handles your data: tools run in your browser, nothing you type is uploaded.',
  subpath: '/privacy/',
});

export default function PrivacyPage() {
  return (
    <article className="max-w-3xl space-y-4">
      <h1 className="text-3xl font-bold">Privacy</h1>
      <p>
        Oriz Markets is a static website. Every calculator, filter and chart runs in your browser. We have no
        server that receives your cashflows, holdings, watchlist or questions.
      </p>
      <h2 className="text-xl font-semibold">What stays on your device</h2>
      <ul className="list-disc space-y-1 pl-5">
        <li>Custom watchlist entries are saved in your browser&apos;s local storage.</li>
        <li>Pasted CSV, CAS, holdings and factsheet text never leave the page.</li>
        <li>Your theme choice and AI settings are stored locally.</li>
      </ul>
      <h2 className="text-xl font-semibold">Optional AI</h2>
      <p>
        AI answers appear only when you press an AI button and accept the consent dialog. The question and the
        numbers shown on the page are sent to the AI service you pick in AI settings, or answered on your
        device. Do not enter private data. AI answers explain numbers only and are not investment advice.
      </p>
      <h2 className="text-xl font-semibold">Ads</h2>
      <p>
        Pages may show Google AdSense ads below the tools, never inside AI answers. You can turn ads off on
        this device in Settings.
      </p>
      <h2 className="text-xl font-semibold">Market data</h2>
      <p>
        Market data is a dated snapshot bundled with the site. It can be out of date. Check NSE, BSE, AMFI,
        SEBI and broker pages before acting.
      </p>
    </article>
  );
}
