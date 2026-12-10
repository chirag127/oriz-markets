'use client';

import { AdSlot } from '@chirag127/ads';

/** One in-page ad below the tool. Never inside AI output panels. Renders nothing when ads are not configured. */
export function AdArea() {
  return <AdSlot slot={process.env.NEXT_PUBLIC_ADSENSE_SLOT_INPAGE ?? ''} />;
}
