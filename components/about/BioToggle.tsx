'use client';

import { useState } from 'react';
import CopyButton from '@/components/CopyButton';

export interface BioToggleProps {
  short: string[];
  long: string[];
  labels: {
    group: string;
    short: string;
    long: string;
    copy: string;
    copied: string;
    copiedAnnouncement: string;
    copyFailed: string;
  };
}

/**
 * Short or long bio, with Copy for whoever pastes it into an intro, an event
 * page or a hiring doc. The server renders the long bio, so the page reads in
 * full without JavaScript.
 */
export default function BioToggle({ short, long, labels }: BioToggleProps) {
  const [mode, setMode] = useState<'short' | 'long'>('long');
  const paragraphs = mode === 'short' ? short : long;

  const segment = (value: 'short' | 'long', text: string) => (
    <button
      type="button"
      aria-pressed={mode === value}
      onClick={() => setMode(value)}
      className={`inline-flex min-h-touch items-center px-4 text-ui transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink ${
        mode === value ? 'bg-sunk font-medium text-ink shadow-[inset_0_-2px_0_var(--color-ink)]' : 'text-muted hover:text-ink'
      }`}
    >
      {text}
    </button>
  );

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label={labels.group} className="inline-flex rounded-control border border-line-strong">
          {segment('short', labels.short)}
          {segment('long', labels.long)}
        </div>
        <CopyButton
          value={paragraphs.join('\n\n')}
          copyLabel={labels.copy}
          copiedLabel={labels.copied}
          announcement={labels.copiedAnnouncement}
          failedLabel={labels.copyFailed}
        />
      </div>
      <div className="mt-6 max-w-measure space-y-5 font-heading text-reading text-prose">
        {paragraphs.map((p) => (
          <p key={p}>{p}</p>
        ))}
      </div>
    </div>
  );
}
