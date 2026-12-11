'use client';

import { useMemo, useState } from 'react';
import { AiPanel } from '@/components/tools/ai/AiPanel';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { GLOSSARY_CATEGORIES, type GlossaryCategory, searchGlossary } from '@/lib/markets/glossary';

export function GlossaryTool() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<GlossaryCategory | 'all'>('all');
  const results = useMemo(() => searchGlossary(query, category), [query, category]);

  return (
    <div className="space-y-6">
      <div className="grid gap-1.5">
        <Label htmlFor="gl-q">Search terms</Label>
        <Input
          id="gl-q"
          type="search"
          placeholder="For example: ROCE, XIRR, GMP, STT"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      <fieldset className="flex flex-wrap gap-1.5">
        <legend className="sr-only">Glossary categories</legend>
        {(['all', ...GLOSSARY_CATEGORIES] as const).map((c) => (
          <button
            key={c}
            type="button"
            aria-pressed={category === c}
            onClick={() => setCategory(c)}
            className={`rounded-md border px-3 py-1.5 text-xs font-medium ${
              category === c ? 'bg-primary text-primary-foreground' : 'bg-background hover:bg-muted'
            }`}
          >
            {c === 'all' ? 'All' : c}
          </button>
        ))}
      </fieldset>
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {results.length} {results.length === 1 ? 'term' : 'terms'}
      </p>
      <dl className="grid gap-3 md:grid-cols-2">
        {results.map((e) => (
          <div key={e.id} id={e.id} className="space-y-1.5 rounded-lg border p-4">
            <dt className="flex items-start justify-between gap-2">
              <span className="font-semibold">{e.term}</span>
              <Badge variant="outline">{e.category}</Badge>
            </dt>
            <dd className="space-y-1.5 text-sm">
              <p>{e.definition}</p>
              <p className="rounded bg-muted/50 px-2 py-1 font-mono text-xs">{e.formula}</p>
              <p className="text-muted-foreground">Example: {e.example}</p>
            </dd>
          </div>
        ))}
      </dl>
      <AiPanel
        feature="markets.glossary"
        context={results
          .slice(0, 8)
          .map((e) => `${e.term}: ${e.definition} Formula: ${e.formula}`)
          .join('\n')}
        title="Ask a follow-up about these terms"
        placeholder="For example: how is ROCE different from ROE for a bank?"
      />
    </div>
  );
}
