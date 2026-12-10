/** Default weights from the oriz-nifty-signal pipeline (util.py WEIGHTS). */
export const DEFAULT_SIGNAL_WEIGHTS: Readonly<Record<string, number>> = {
  nifty_pe: 0.38,
  buffett: 0.24,
  mmi: 0.19,
  nifty500_pe: 0.14,
  news_sentiment: 0.05,
};

export type SignalZone = 'Attractive' | 'Reasonable' | 'Fully valued' | 'Expensive';

/**
 * Weighted mean over the indicators that have a score, with the weights renormalised over that set.
 * Returns null when no weighted indicator has a score. Rounded to one decimal, like the Python pipeline.
 */
export function compositeScore(
  scores: Readonly<Record<string, number | null | undefined>>,
  weights: Readonly<Record<string, number>> = DEFAULT_SIGNAL_WEIGHTS,
): number | null {
  let numSum = 0;
  let den = 0;
  for (const [key, score] of Object.entries(scores)) {
    const w = weights[key] ?? 0;
    if (score === null || score === undefined || !Number.isFinite(score) || w <= 0) continue;
    numSum += w * score;
    den += w;
  }
  if (den === 0) return null;
  return Math.round((numSum / den) * 10) / 10;
}

/** Same thresholds as the old verdict_label: 70, 55 and 40. Labels describe valuation, not an action. */
export function signalZone(score: number): SignalZone {
  if (score >= 70) return 'Attractive';
  if (score >= 55) return 'Reasonable';
  if (score >= 40) return 'Fully valued';
  return 'Expensive';
}

const ZONE_TEXT: Record<SignalZone, string> = {
  Attractive: 'Most valuation gauges are below their usual ranges.',
  Reasonable: 'Valuations are near or slightly below their usual ranges.',
  'Fully valued': 'Valuations are near or above their usual ranges.',
  Expensive: 'Most valuation gauges are well above their usual ranges.',
};

export function signalSentence(score: number, used: number, total: number): string {
  const zone = signalZone(score);
  return `The composite score is ${score.toFixed(1)} out of 100 (${zone}), from ${used} of ${total} indicators. ${ZONE_TEXT[zone]} A score is a summary of past-relative valuation, not a forecast.`;
}
