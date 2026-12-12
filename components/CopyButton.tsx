'use client';

import { useState } from 'react';
import { cx } from '@/lib/cx';
import { CopyIcon } from './ui/icons';

interface CopyButtonProps {
  value: string;
  copyLabel: string;
  copiedLabel: string;
  /** Announced when the copy succeeds; the visible label change is silent. */
  announcement: string;
  /** Shown briefly when the clipboard write throws. */
  failedLabel?: string;
  /** 'band' on the back cover, 'paper' everywhere else. */
  tone?: 'paper' | 'band';
}

export default function CopyButton({
  value,
  copyLabel,
  copiedLabel,
  announcement,
  failedLabel,
  tone = 'paper',
}: CopyButtonProps) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setState('copied');
    } catch {
      setState('failed');
    }
    setTimeout(() => setState('idle'), 1800);
  };

  const label =
    state === 'copied' ? `${copiedLabel} ✓` : state === 'failed' ? (failedLabel ?? copyLabel) : copyLabel;

  return (
    <>
      <button
        type="button"
        onClick={onCopy}
        aria-label={`${copyLabel} ${value}`}
        className={cx(
          'inline-flex min-h-touch shrink-0 items-center gap-1.5 rounded-control border px-3.5 text-label transition-colors duration-(--dur-hover) ease-standard',
          tone === 'band'
            ? 'border-line-band bg-band-raised text-band-text hover:border-control-band'
            : 'border-control bg-transparent text-ink hover:border-ink hover:bg-sunk'
        )}
      >
        <CopyIcon className="size-3.5" />
        {label}
      </button>
      <span className="sr-only" role="status">
        {state === 'copied' ? announcement : ''}
        {state === 'failed' ? failedLabel : ''}
      </span>
    </>
  );
}
