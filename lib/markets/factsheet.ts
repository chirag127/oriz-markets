export interface FactsheetMetrics {
  readonly terPct?: number;
  readonly aumCr?: number;
  readonly exitLoad?: string;
  readonly benchmark?: string;
  readonly riskometer?: string;
  readonly fundManager?: string;
  readonly inception?: string;
}

function firstLine(value: string | undefined): string | undefined {
  const v = value
    ?.split(/\r?\n/)[0]
    ?.trim()
    .replace(/[.;,]+$/, '');
  return v ? v.slice(0, 140) : undefined;
}

/** Pulls common scheme facts out of pasted factsheet text with regular expressions. Runs on the device. */
export function extractFactsheet(text: string): FactsheetMetrics {
  const out: Record<string, string | number> = {};
  const ter = /(?:total\s+expense\s+ratio|expense\s+ratio|\bTER\b)[^\d\n]{0,40}(\d{1,2}(?:\.\d+)?)\s*%/i.exec(
    text,
  );
  if (ter) out.terPct = Number(ter[1]);
  const aum =
    /(?:\bAUM\b|assets\s+under\s+management)[^\d\n]{0,40}?([\d,]+(?:\.\d+)?)\s*(crore|cr\.?|lakh|lac)?/i.exec(
      text,
    );
  if (aum) {
    const raw = Number((aum[1] ?? '').replace(/,/g, ''));
    const unit = (aum[2] ?? 'cr').toLowerCase();
    if (Number.isFinite(raw)) out.aumCr = unit.startsWith('la') ? raw / 100 : raw;
  }
  const exit = /exit\s+load\s*[:\-–]?\s*([^\n]{3,160})/i.exec(text);
  const exitLoad = firstLine(exit?.[1]);
  if (exitLoad) out.exitLoad = exitLoad;
  const bench = /benchmark(?:\s+index)?\s*[:\-–]?\s*([^\n]{3,120})/i.exec(text);
  const benchmark = firstLine(bench?.[1]);
  if (benchmark) out.benchmark = benchmark;
  const risk = /\b(very high|moderately high|low to moderate|high|moderate|low)\s+risk\b/i.exec(text);
  if (risk?.[1]) out.riskometer = `${risk[1].toLowerCase()} risk`;
  const fm = /fund\s+manager(?:\(s\)|s)?\s*[:\-–]?\s*([^\n]{3,120})/i.exec(text);
  const fundManager = firstLine(fm?.[1]);
  if (fundManager) out.fundManager = fundManager;
  const inc = /(?:inception|allotment)\s+date\s*[:\-–]?\s*([^\n]{6,40})/i.exec(text);
  const inception = firstLine(inc?.[1]);
  if (inception) out.inception = inception;
  return out as FactsheetMetrics;
}

/** Template sentences from the extracted facts. Only restates what was found. */
export function factsheetSentences(m: FactsheetMetrics): string[] {
  const lines: string[] = [];
  if (m.terPct !== undefined) {
    const band = m.terPct <= 0.5 ? 'low' : m.terPct <= 1.25 ? 'moderate' : 'high';
    lines.push(`The expense ratio is ${m.terPct}% a year, which is ${band} for an Indian equity fund.`);
  }
  if (m.aumCr !== undefined)
    lines.push(`Assets under management are about ₹${m.aumCr.toLocaleString('en-IN')} crore.`);
  if (m.exitLoad) lines.push(`Exit load: ${m.exitLoad}.`);
  if (m.benchmark) lines.push(`Benchmark: ${m.benchmark}.`);
  if (m.riskometer) lines.push(`The riskometer shows ${m.riskometer}.`);
  if (m.fundManager) lines.push(`Fund manager: ${m.fundManager}.`);
  if (m.inception) lines.push(`Inception date: ${m.inception}.`);
  return lines;
}

export interface FundSleeve {
  readonly id: string;
  readonly name: string;
  readonly sleeve: string;
  readonly ticker?: string;
  readonly expectedReturn: number;
  readonly volatility: number;
  readonly histCagr?: {
    readonly y1?: number;
    readonly y3?: number;
    readonly y5?: number;
    readonly y10?: number;
  };
  readonly sourceUrl?: string;
}

export const SLEEVE_LABELS: Readonly<Record<string, string>> = {
  'indian-equity': 'Indian equity',
  'global-value': 'Global value',
  concentrated: 'Concentrated / thematic',
  arbitrage: 'Arbitrage and liquid',
  'intl-equity': 'International equity',
  gold: 'Gold',
  'reits-invits': 'REITs and InvITs',
  'p2p-lending': 'P2P lending',
  'debt-alt': 'Debt',
};

/** Build-time plain summary of one sleeve's assumptions. */
export function sleeveSummary(f: FundSleeve, riskFree: number): string {
  const cagr = f.histCagr ?? {};
  const hist = (['y10', 'y5', 'y3', 'y1'] as const)
    .filter((k) => cagr[k] !== undefined)
    .map((k) => `${k.slice(1)}-year CAGR ${((cagr[k] ?? 0) * 100).toFixed(1)}%`);
  const sharpe = f.volatility > 0 ? (f.expectedReturn - riskFree) / f.volatility : 0;
  return [
    `Planning assumption: ${(f.expectedReturn * 100).toFixed(1)}% a year with ${(f.volatility * 100).toFixed(0)}% volatility (ratio of excess return to volatility ${sharpe.toFixed(2)}).`,
    hist.length > 0 ? `Past figures: ${hist.join(', ')}. Past returns do not predict future returns.` : '',
  ]
    .filter(Boolean)
    .join(' ');
}
