'use client';

import { useRef, type ReactNode } from 'react';
import { useSwap } from '@/lib/use-swap';

/** Wraps server-rendered rows and layers and gives them the swap behaviour (lib/use-swap.ts). */
export default function SwapScope({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useSwap(ref);
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
