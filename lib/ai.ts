'use client';

import {
  type AiFeature,
  type AiSettingsStore,
  createAiSettingsStore,
  createSettingsClient,
} from '@chirag127/ai-settings';
import type { AiClient } from '@chirag127/oz-ai';

export const YMYL_AI_DISCLAIMER =
  'Educational explanation only, not SEBI-registered investment advice. AI only explains concepts or numbers you provide and can make mistakes. Always verify with official filings and a qualified advisor.';

/** Feature ids used by the AI follow-up panels. They key the per-feature privacy choice in AI settings. */
export type MarketAiFeatureId = 'markets.nifty-signal' | 'markets.factsheet' | 'markets.glossary';

/**
 * Every AI feature in this app, with its privacy floor. Nifty Signal and Glossary send only public numbers and
 * glossary text. The factsheet panel sends text the user pasted (money details), so it never uses tiers that
 * may log prompts.
 */
export const MARKET_AI_FEATURES = [
  { id: 'markets.nifty-signal', label: 'Markets: Nifty Signal follow-up' },
  { id: 'markets.factsheet', label: 'Markets: factsheet follow-up', floor: 'no-log' },
  { id: 'markets.glossary', label: 'Markets: glossary follow-up' },
] as const satisfies readonly (AiFeature & { id: MarketAiFeatureId })[];

export function marketAiFeature(id: MarketAiFeatureId): AiFeature {
  const feature = MARKET_AI_FEATURES.find((f) => f.id === id);
  if (!feature) throw new Error(`Unknown AI feature: ${id}`);
  return feature;
}

let sharedStore: AiSettingsStore | null = null;
let sharedClient: (AiClient & { dispose(): void }) | null = null;

export function getMarketAiStore(): AiSettingsStore {
  if (!sharedStore) {
    sharedStore = createAiSettingsStore();
  }
  return sharedStore;
}

/** The default oz-ai chain (gpt4free, Pollinations, GrexLabs, on-device, own keys), following the user's settings. */
export function getMarketAiClient(): AiClient {
  if (!sharedClient) {
    sharedClient = createSettingsClient(getMarketAiStore());
  }
  return sharedClient;
}
