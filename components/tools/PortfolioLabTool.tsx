'use client';

import { useMemo, useState } from 'react';
import { LazySeriesChart } from '@/components/tools/charts/LazySeriesChart';
import { NumberField, Stat, TableWrap, TD, TH } from '@/components/tools/fields';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { inr } from '@/lib/markets/format';
import {
  belowFloor,
  type Correlations,
  DEFAULT_FLOOR,
  DEFAULT_SLEEVE_CAPS,
  type LabAsset,
  monteCarlo,
  OBJECTIVE_LABELS,
  type Objective,
  optimize,
  PROFILE_LABELS,
  projectScenarios,
  QUESTIONS,
  type RiskProfile,
  scoreAnswers,
} from '@/lib/markets/portfolio-lab';

export interface PortfolioLabToolProps {
  readonly assets: readonly LabAsset[];
  readonly correlations: Correlations;
  readonly sleeveLabels: Readonly<Record<string, string>>;
  readonly asOf: string;
  readonly riskFree: number;
}

const OBJECTIVES = Object.keys(OBJECTIVE_LABELS) as Objective[];
const PROFILES = Object.keys(PROFILE_LABELS) as RiskProfile[];
const pct1 = (x: number) => `${(x * 100).toFixed(1)}%`;

export function PortfolioLabTool({
  assets,
  correlations,
  sleeveLabels,
  asOf,
  riskFree,
}: PortfolioLabToolProps) {
  const [objective, setObjective] = useState<Objective>('maxSharpe');
  const [profile, setProfile] = useState<RiskProfile>('balanced');
  const [includeBelow, setIncludeBelow] = useState(false);
  const [useCaps, setUseCaps] = useState(true);
  const [start, setStart] = useState(1_000_000);
  const [monthly, setMonthly] = useState(10_000);
  const [years, setYears] = useState(10);
  const [answers, setAnswers] = useState<Record<string, number>>({});

  const result = useMemo(
    () =>
      optimize(assets, correlations, objective, {
        includeBelowFloor: includeBelow,
        caps: useCaps ? DEFAULT_SLEEVE_CAPS : undefined,
        riskFree,
        profile,
      }),
    [assets, correlations, objective, includeBelow, useCaps, riskFree, profile],
  );

  const byId = useMemo(() => new Map(assets.map((a) => [a.id, a])), [assets]);
  const rows = useMemo(
    () =>
      (result?.allocation ?? [])
        .filter((w) => w.weight > 0.001)
        .sort((a, b) => b.weight - a.weight)
        .map((w) => ({ ...w, asset: byId.get(w.assetId) })),
    [result, byId],
  );
  const flagged = useMemo(() => belowFloor(assets), [assets]);

  const horizon = Number.isFinite(years) ? Math.min(40, Math.max(1, Math.round(years))) : 10;
  const startAmt = Number.isFinite(start) ? Math.max(0, start) : 0;
  const monthlyAmt = Number.isFinite(monthly) ? Math.max(0, monthly) : 0;

  const chartData = useMemo(() => {
    if (!result) return [];
    const { expectedReturn: r, volatility: v } = result.stats;
    const sc = projectScenarios(startAmt, monthlyAmt, r, v, horizon);
    const mc = monteCarlo(startAmt, monthlyAmt, r, v, horizon);
    return sc.map((s, i) => ({
      year: `Y${s.year}`,
      bear: Math.round(s.bear),
      base: Math.round(s.base),
      bull: Math.round(s.bull),
      p10: Math.round(mc[i]?.p10 ?? 0),
      p90: Math.round(mc[i]?.p90 ?? 0),
    }));
  }, [result, startAmt, monthlyAmt, horizon]);
  const last = chartData[chartData.length - 1];

  const answeredAll = QUESTIONS.every((x) => answers[x.id] !== undefined);
  const scored = scoreAnswers(answers);
  const hasP2P = rows.some((r) => r.asset?.sleeve === 'p2p-lending');

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Build a mix</CardTitle>
          <CardDescription>
            {assets.length} planning assets with forward return and volatility assumptions as of {asOf}.
            Risk-free rate {pct1(riskFree)}.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="pl-objective">Objective</Label>
              <NativeSelect
                id="pl-objective"
                value={objective}
                onChange={(e) => setObjective(e.target.value as Objective)}
              >
                {OBJECTIVES.map((o) => (
                  <option key={o} value={o}>
                    {OBJECTIVE_LABELS[o]}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="pl-profile">Risk profile (used by the risk-profile mix)</Label>
              <NativeSelect
                id="pl-profile"
                value={profile}
                onChange={(e) => setProfile(e.target.value as RiskProfile)}
              >
                {PROFILES.map((p) => (
                  <option key={p} value={p}>
                    {PROFILE_LABELS[p]}
                  </option>
                ))}
              </NativeSelect>
            </div>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <label className="inline-flex items-center gap-2">
              <input
                id="pl-below"
                type="checkbox"
                checked={includeBelow}
                onChange={(e) => setIncludeBelow(e.target.checked)}
                className="accent-primary"
              />
              Include assets below the {pct1(DEFAULT_FLOOR)} return floor
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                id="pl-caps"
                type="checkbox"
                checked={useCaps}
                onChange={(e) => setUseCaps(e.target.checked)}
                className="accent-primary"
              />
              Cap each asset by sleeve (for example P2P 15%, gold 12%)
            </label>
          </div>
          <div className="grid gap-4 border-t pt-4 sm:grid-cols-3">
            <NumberField id="pl-start" label="Lump sum now (₹)" value={start} onChange={setStart} min={0} />
            <NumberField
              id="pl-monthly"
              label="Monthly SIP (₹)"
              value={monthly}
              onChange={setMonthly}
              min={0}
            />
            <NumberField
              id="pl-years"
              label="Horizon (years, 1 to 40)"
              value={years}
              onChange={setYears}
              min={1}
              max={40}
              step={1}
            />
          </div>
        </CardContent>
      </Card>

      {!result ? (
        <p
          role="alert"
          className="rounded-lg border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive"
        >
          No asset clears the return floor. Tick &quot;Include assets below the floor&quot; to continue.
        </p>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-4">
            <Stat
              label="Expected return"
              value={pct1(result.stats.expectedReturn)}
              hint="Planning assumption"
            />
            <Stat label="Volatility" value={pct1(result.stats.volatility)} hint="Annual standard deviation" />
            <Stat
              label="Sharpe ratio"
              value={result.stats.sharpe.toFixed(2)}
              hint="Excess return per unit risk"
            />
            <Stat
              label={`Base case in ${horizon} years`}
              value={last ? inr(last.base) : 'n/a'}
              hint={last ? `Monte Carlo 10th to 90th: ${inr(last.p10)} to ${inr(last.p90)}` : undefined}
            />
          </div>

          <TableWrap label="Suggested allocation">
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th className={TH}>Asset</th>
                  <th className={TH}>Sleeve</th>
                  <th className={TH}>Weight</th>
                  <th className={TH}>Exp. return</th>
                  <th className={TH}>Volatility</th>
                  <th className={TH}>Amount now</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.assetId}>
                    <td className={`${TD} font-medium`}>{r.asset?.name ?? r.assetId}</td>
                    <td className={TD}>{sleeveLabels[r.asset?.sleeve ?? ''] ?? r.asset?.sleeve}</td>
                    <td className={TD}>{pct1(r.weight)}</td>
                    <td
                      className={`${TD} ${r.asset && r.asset.expectedReturn < DEFAULT_FLOOR ? 'text-destructive' : ''}`}
                    >
                      {r.asset ? pct1(r.asset.expectedReturn) : 'n/a'}
                    </td>
                    <td className={TD}>{r.asset ? pct1(r.asset.volatility) : 'n/a'}</td>
                    <td className={TD}>{inr(startAmt * r.weight)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>

          <Card>
            <CardHeader>
              <CardTitle>Wealth projection</CardTitle>
              <CardDescription>
                Bear and bull use return minus and plus one volatility. The Monte Carlo band runs 1,000 seeded
                paths.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <LazySeriesChart
                data={chartData}
                xKey="year"
                label="Projected portfolio value by year"
                lines={[
                  { key: 'bear', label: 'Bear', color: '#dc2626' },
                  { key: 'base', label: 'Base', color: '#2563eb' },
                  { key: 'bull', label: 'Bull', color: '#16a34a' },
                  { key: 'p10', label: 'Monte Carlo 10th', color: '#a3a3a3' },
                  { key: 'p90', label: 'Monte Carlo 90th', color: '#737373' },
                ]}
              />
            </CardContent>
          </Card>
        </>
      )}

      {(hasP2P || flagged.length > 0) && (
        <Card>
          <CardHeader>
            <CardTitle>Honesty notes</CardTitle>
            <CardDescription>
              These assets fall below the {pct1(DEFAULT_FLOOR)} forward-return floor and are left out unless
              you include them.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <ul className="grid gap-1 sm:grid-cols-2">
              {flagged.map((a) => (
                <li key={a.id}>
                  {a.name}: <span className="text-destructive">{pct1(a.expectedReturn)}</span>
                </li>
              ))}
            </ul>
            {hasP2P && (
              <p role="note" className="rounded-lg border border-destructive/50 bg-destructive/10 p-3">
                P2P lending: advertised 10 to 18% returns are gross and before defaults. The lender bears the
                full default loss, there is no deposit guarantee, and money can be locked in. A realistic net
                return is closer to 6 to 10%.
              </p>
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Risk-profile questionnaire</CardTitle>
          <CardDescription>
            Answer {QUESTIONS.length} questions to get a risk score from 0 to 100. Answers stay in this page.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            {QUESTIONS.map((question) => (
              <div key={question.id} className="grid gap-1.5">
                <Label htmlFor={`pl-q-${question.id}`}>{question.prompt}</Label>
                <NativeSelect
                  id={`pl-q-${question.id}`}
                  value={answers[question.id] === undefined ? '' : String(answers[question.id])}
                  onChange={(e) =>
                    setAnswers((prev) => {
                      const next = { ...prev };
                      if (e.target.value === '') delete next[question.id];
                      else next[question.id] = Number(e.target.value);
                      return next;
                    })
                  }
                >
                  <option value="">Choose an answer</option>
                  {question.options.map((o) => (
                    <option key={o.label} value={o.score}>
                      {o.label}
                    </option>
                  ))}
                </NativeSelect>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3 border-t pt-4 text-sm" aria-live="polite">
            {answeredAll ? (
              <>
                <span id="pl-score">
                  Risk score {scored.riskScore.toFixed(0)} of 100:{' '}
                  <strong>{PROFILE_LABELS[scored.profile]}</strong>.
                </span>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    setProfile(scored.profile);
                    setObjective('profile');
                  }}
                >
                  Use this profile mix
                </Button>
              </>
            ) : (
              <span>
                {Object.keys(answers).length} of {QUESTIONS.length} answered.
              </span>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
