export interface ParsedHoldings {
  readonly holdings: Map<string, { name: string; weight: number }>;
  readonly errors: string[];
}

function key(name: string): string {
  return name
    .toUpperCase()
    .replace(/\b(LTD|LIMITED|CORPORATION|CORP|INDIA|THE)\b\.?/g, '')
    .replace(/[^A-Z0-9&]+/g, ' ')
    .trim();
}

/** One holding per line: a name and a weight, for example "HDFC Bank Ltd, 8.4" or "Infosys\t5.1%". */
export function parseHoldings(text: string): ParsedHoldings {
  const holdings = new Map<string, { name: string; weight: number }>();
  const errors: string[] = [];
  text.split(/\r?\n/).forEach((line, index) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    const match = /^(.*?)[\s,;\t:]+(\d+(?:\.\d+)?)\s*%?\s*$/.exec(trimmed);
    if (!match) {
      if (index > 0) errors.push(`Line ${index + 1}: no weight in "${trimmed}".`);
      return;
    }
    const name = (match[1] ?? '').replace(/[,;:]+$/, '').trim();
    const weight = Number(match[2]);
    const k = key(name);
    if (!k || !Number.isFinite(weight)) return;
    const prev = holdings.get(k);
    holdings.set(k, { name: prev?.name ?? name, weight: (prev?.weight ?? 0) + weight });
  });
  return { holdings, errors };
}

export interface OverlapRow {
  readonly name: string;
  readonly a: number;
  readonly b: number;
  readonly min: number;
}

export interface OverlapResult {
  readonly overlapPct: number;
  readonly common: OverlapRow[];
  readonly onlyA: number;
  readonly onlyB: number;
  readonly totalA: number;
  readonly totalB: number;
}

/** Weight overlap = sum over shared stocks of min(weight in A, weight in B). */
export function overlap(
  a: ReadonlyMap<string, { name: string; weight: number }>,
  b: ReadonlyMap<string, { name: string; weight: number }>,
): OverlapResult {
  const common: OverlapRow[] = [];
  for (const [k, ha] of a) {
    const hb = b.get(k);
    if (hb) common.push({ name: ha.name, a: ha.weight, b: hb.weight, min: Math.min(ha.weight, hb.weight) });
  }
  common.sort((x, y) => y.min - x.min);
  const sum = (m: ReadonlyMap<string, { weight: number }>) =>
    [...m.values()].reduce((s, h) => s + h.weight, 0);
  return {
    overlapPct: Math.round(common.reduce((s, r) => s + r.min, 0) * 100) / 100,
    common,
    onlyA: a.size - common.length,
    onlyB: b.size - common.length,
    totalA: Math.round(sum(a) * 100) / 100,
    totalB: Math.round(sum(b) * 100) / 100,
  };
}

export function overlapSentence(r: OverlapResult): string {
  const level = r.overlapPct >= 40 ? 'high' : r.overlapPct >= 20 ? 'moderate' : 'low';
  const top = r.common[0];
  const topText = top ? ` The largest shared holding is ${top.name} (${top.min.toFixed(2)}% overlap).` : '';
  return `The two portfolios share ${r.common.length} stocks with a weight overlap of ${r.overlapPct.toFixed(2)}%, which is ${level}.${topText}`;
}

export const SAMPLE_FUND_A = `HDFC Bank, 9.5
ICICI Bank, 7.8
Reliance Industries, 6.2
Infosys, 5.4
Bharti Airtel, 4.1
Larsen & Toubro, 3.6
ITC, 3.2
Axis Bank, 2.9
Kotak Mahindra Bank, 2.7
Maruti Suzuki, 2.1`;

export const SAMPLE_FUND_B = `HDFC Bank, 8.1
Reliance Industries, 7.4
ICICI Bank, 6.3
Tata Consultancy Services, 5.2
Infosys, 4.0
Sun Pharmaceutical, 3.8
Bajaj Finance, 3.1
ITC, 2.5
Hindustan Unilever, 2.4
Titan Company, 2.0`;
