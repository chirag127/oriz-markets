import type * as React from 'react';
import { cn } from '@/lib/utils';

function Separator({ className, ...props }: React.ComponentProps<'hr'>) {
  return <hr data-slot="separator" className={cn('my-4 border-t border-border', className)} {...props} />;
}

export { Separator };
