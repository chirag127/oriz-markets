'use client';

import { type AiSettingsStore, createAiSettingsStore, createSettingsClient } from '@chirag127/ai-settings';
import type { AiClient } from '@chirag127/oz-ai';

export const YMYL_AI_DISCLAIMER =
  'Educational explanation only, not SEBI-registered investment advice. AI only explains concepts or numbers you provide and can make mistakes. Always verify with official filings and a qualified advisor.';

let sharedStore: AiSettingsStore | null = null;
let sharedClient: (AiClient & { dispose(): void }) | null = null;

export function getMarketAiStore(): AiSettingsStore {
  if (!sharedStore) {
    sharedStore = createAiSettingsStore();
  }
  return sharedStore;
}

export function getMarketAiClient(): AiClient {
  if (!sharedClient) {
    sharedClient = createSettingsClient(getMarketAiStore());
  }
  return sharedClient;
}
