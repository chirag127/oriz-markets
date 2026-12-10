export type MmiZone = 'Extreme Fear' | 'Fear' | 'Greed' | 'Extreme Greed';

export const MMI_ZONES: readonly { readonly zone: MmiZone; readonly from: number; readonly to: number }[] = [
  { zone: 'Extreme Fear', from: 0, to: 30 },
  { zone: 'Fear', from: 30, to: 50 },
  { zone: 'Greed', from: 50, to: 70 },
  { zone: 'Extreme Greed', from: 70, to: 100 },
];

/** Tickertape 4-zone model: below 30 Extreme Fear, 30-50 Fear, 50-70 Greed, 70 and above Extreme Greed. */
export function classifyMmi(value: number): MmiZone {
  if (value < 30) return 'Extreme Fear';
  if (value < 50) return 'Fear';
  if (value < 70) return 'Greed';
  return 'Extreme Greed';
}

export interface MmiPoint {
  readonly date: string;
  readonly value: number;
  readonly zone: string;
}

export interface MmiStats {
  readonly count: number;
  readonly min: MmiPoint;
  readonly max: MmiPoint;
  readonly average: number;
  readonly zoneDays: Readonly<Record<MmiZone, number>>;
  /** Consecutive latest days in the same zone as the last point. */
  readonly streak: number;
}

export function mmiStats(points: readonly MmiPoint[]): MmiStats | null {
  const first = points[0];
  if (!first) return null;
  let min = first;
  let max = first;
  let sum = 0;
  const zoneDays: Record<MmiZone, number> = { 'Extreme Fear': 0, Fear: 0, Greed: 0, 'Extreme Greed': 0 };
  for (const p of points) {
    if (p.value < min.value) min = p;
    if (p.value > max.value) max = p;
    sum += p.value;
    zoneDays[classifyMmi(p.value)] += 1;
  }
  const lastZone = classifyMmi(points[points.length - 1]?.value ?? first.value);
  let streak = 0;
  for (let i = points.length - 1; i >= 0; i -= 1) {
    const p = points[i];
    if (!p || classifyMmi(p.value) !== lastZone) break;
    streak += 1;
  }
  return {
    count: points.length,
    min,
    max,
    average: Math.round((sum / points.length) * 100) / 100,
    zoneDays,
    streak,
  };
}

const ZONE_NOTE: Record<MmiZone, string> = {
  'Extreme Fear': 'Historically this zone has come with sharp sell-offs and pessimistic headlines.',
  Fear: 'Sentiment is cautious; investors are more worried than usual.',
  Greed: 'Sentiment is optimistic; investors are more eager than usual.',
  'Extreme Greed': 'Historically this zone has come with stretched prices and crowded trades.',
};

/** Deterministic plain-words reading of the latest value. Educational, not advice. */
export function mmiSentence(value: number, previous?: number): string {
  const zone = classifyMmi(value);
  let move = '';
  if (previous !== undefined && Number.isFinite(previous)) {
    const diff = Math.round((value - previous) * 100) / 100;
    if (diff > 0) move = ` It is up ${diff.toFixed(2)} points from the previous reading.`;
    else if (diff < 0) move = ` It is down ${Math.abs(diff).toFixed(2)} points from the previous reading.`;
    else move = ' It is unchanged from the previous reading.';
  }
  return `The Market Mood Index reads ${value.toFixed(2)}, which is in the ${zone} zone.${move} ${ZONE_NOTE[zone]}`;
}
