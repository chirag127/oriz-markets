'use client';

import { AiAssist } from '@chirag127/ai-settings';
import type { Privacy } from '@chirag127/oz-ai';
import { useId, useMemo, useState } from 'react';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { getMarketAiClient, YMYL_AI_DISCLAIMER } from '@/lib/ai';

export interface AiExplainProps {
  /** Facts and computed numbers the answer may use. */
  readonly context: string;
  readonly title?: string;
  readonly placeholder?: string;
  /** `local` for personal data: only on-device AI may answer. */
  readonly privacy?: Privacy;
}

/**
 * Optional follow-up question about numbers the tool already computed. YMYL rule: the AI only explains,
 * never recommends. No ads are shown in this panel. Loaded lazily through AiPanel.
 */
export default function AiExplain({
  context,
  title = 'Ask a follow-up question',
  placeholder = 'For example: what does this number mean?',
  privacy,
}: AiExplainProps) {
  const id = useId();
  const client = useMemo(() => getMarketAiClient(), []);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const instruction = [
    'You explain Indian stock market and mutual fund concepts for education.',
    'Use only the facts and numbers in the context. If the context does not answer the question, say so.',
    'Never recommend buying, selling or holding any security, and never predict prices.',
    'Answer in plain English in under 150 words.',
    `Context:\n${context.slice(0, 6000)}`,
  ].join(' ');

  return (
    <section aria-labelledby={`${id}-title`} className="space-y-3 rounded-xl border p-4" data-nosnippet>
      <h2 id={`${id}-title`} className="text-base font-semibold">
        {title}
      </h2>
      <div className="grid gap-1.5">
        <Label htmlFor={`${id}-q`}>Your question</Label>
        <Textarea
          id={`${id}-q`}
          value={question}
          placeholder={placeholder}
          onChange={(e) => setQuestion(e.target.value)}
          className="min-h-16"
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <AiAssist
          client={client}
          instruction={instruction}
          value={question}
          onFill={setAnswer}
          label="Explain with AI"
          privacy={privacy}
          disabled={question.trim() === ''}
        />
        <a
          href="https://oriz.in/settings/"
          className="text-sm text-muted-foreground underline-offset-4 hover:underline"
        >
          AI settings
        </a>
      </div>
      {answer && (
        <output htmlFor={`${id}-q`} className="block whitespace-pre-wrap rounded-md bg-muted/40 p-3 text-sm">
          {answer}
        </output>
      )}
      <p className="text-xs text-muted-foreground">
        {privacy === 'local' ? 'Private mode: only AI that runs on this device can answer. ' : ''}
        {YMYL_AI_DISCLAIMER}
      </p>
    </section>
  );
}
