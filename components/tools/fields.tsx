import type { ReactNode } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

interface NumberFieldProps {
  readonly id: string;
  readonly label: string;
  readonly value: number;
  readonly onChange: (value: number) => void;
  readonly step?: number | 'any';
  readonly min?: number;
  readonly max?: number;
  readonly hint?: string;
}

export function NumberField({ id, label, value, onChange, step = 'any', min, max, hint }: NumberFieldProps) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type="number"
        inputMode="decimal"
        value={Number.isFinite(value) ? value : ''}
        step={step}
        min={min}
        max={max}
        onChange={(e) => onChange(e.target.value === '' ? Number.NaN : Number(e.target.value))}
      />
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

interface OptionalNumberFieldProps {
  readonly id: string;
  readonly label: string;
  readonly value: number | null;
  readonly onChange: (value: number | null) => void;
  readonly placeholder?: string;
}

/** Empty input means "no limit" (null). */
export function OptionalNumberField({
  id,
  label,
  value,
  onChange,
  placeholder = 'Any',
}: OptionalNumberFieldProps) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type="number"
        inputMode="decimal"
        step="any"
        placeholder={placeholder}
        value={value ?? ''}
        onChange={(e) => {
          const n = Number(e.target.value);
          onChange(e.target.value === '' || !Number.isFinite(n) ? null : n);
        }}
      />
    </div>
  );
}

export function Stat({
  label,
  value,
  hint,
}: {
  readonly label: string;
  readonly value: ReactNode;
  readonly hint?: string;
}) {
  return (
    <div className="rounded-lg border bg-muted/30 p-3">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-1 text-lg font-semibold tabular-nums">{value}</div>
      {hint && <div className="mt-0.5 text-xs text-muted-foreground">{hint}</div>}
    </div>
  );
}

/** Horizontally scrollable table region that keyboard users can reach. */
export function TableWrap({
  label,
  children,
  className,
}: {
  readonly label: string;
  readonly children: ReactNode;
  readonly className?: string;
}) {
  return (
    <section
      aria-label={label}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrollable table must be reachable with the keyboard
      tabIndex={0}
      className={cn(
        'overflow-x-auto rounded-lg border focus-visible:outline-2 focus-visible:outline-ring',
        className,
      )}
    >
      {children}
    </section>
  );
}

export const TH =
  'whitespace-nowrap border-b bg-muted/50 px-3 py-2 text-left text-xs font-medium text-muted-foreground';
export const TD = 'border-b px-3 py-2 align-top tabular-nums';
