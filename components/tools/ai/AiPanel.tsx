'use client';

import dynamic from 'next/dynamic';
import type { AiExplainProps } from './AiExplain';

// oz-ai and ai-settings load only when the panel mounts, outside the first-load bundle.
const AiExplain = dynamic(() => import('./AiExplain'), {
  ssr: false,
  loading: () => <p className="text-sm text-muted-foreground">Loading the AI panel…</p>,
});

export function AiPanel(props: AiExplainProps) {
  return <AiExplain {...props} />;
}
