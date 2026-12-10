'use client';

import { AdsProvider } from '@chirag127/ads';
import type { ReactNode } from 'react';

/** Ads stay off until NEXT_PUBLIC_ADS_ENABLED and NEXT_PUBLIC_ADSENSE_CLIENT are set at build time. */
export function Providers({ children }: { readonly children: ReactNode }) {
  return (
    <AdsProvider
      enabled={process.env.NEXT_PUBLIC_ADS_ENABLED}
      client={process.env.NEXT_PUBLIC_ADSENSE_CLIENT}
    >
      {children}
    </AdsProvider>
  );
}
