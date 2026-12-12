import { statusOf, type StatusKey } from '@/lib/project';
import { cx } from '@/lib/cx';
import type { Tone } from './ui/Button';
import { LockIcon } from './ui/icons';

/**
 * The status glyph: a filled 8px olive circle for live and open registration,
 * a lock for internal and private, a half-filled circle for staging, an open
 * circle for not released yet. Never colour alone: StatusMark puts the word
 * next to it. No hooks, so client lists (⌘K) can render it too.
 * The glyph comes from statusOf() (lib/project.ts, client-safe), the one
 * place that maps a status to a glyph; this file never keeps its own table.
 */
export function StatusGlyph({
  status,
  tone = 'paper',
  className,
}: {
  status: StatusKey;
  tone?: Tone;
  className?: string;
}) {
  const kind = statusOf({ release: status, liveUrl: null, stagingUrl: null }).glyph;
  if (kind === 'lock') return <LockIcon className={cx('size-3 shrink-0', className)} />;
  const colour = tone === 'band' ? 'text-band-text' : kind === 'dot' ? 'text-live' : 'text-muted';
  return (
    <svg
      viewBox="0 0 12 12"
      aria-hidden="true"
      focusable="false"
      className={cx('size-3 shrink-0', colour, className)}
    >
      {kind === 'dot' && <circle cx="6" cy="6" r="4" fill="currentColor" />}
      {kind === 'half' && (
        <>
          <circle cx="6" cy="6" r="3.5" fill="none" stroke="currentColor" strokeWidth="1.3" />
          <path d="M6 2.5a3.5 3.5 0 0 1 0 7z" fill="currentColor" />
        </>
      )}
      {kind === 'open' && <circle cx="6" cy="6" r="3.5" fill="none" stroke="currentColor" strokeWidth="1.3" />}
    </svg>
  );
}

/**
 * Glyph + word. `label` is already localised: `statusOf(p, locale).label`
 * (the project's statusNote, else the status word) or `dto.status.label`.
 * Call it as <StatusMark status={s.key} label={s.label} />. Never pass the
 * whole status object as `status` (CONTRACTS §4).
 */
export default function StatusMark({
  status,
  label,
  tone = 'paper',
  className,
}: {
  status: StatusKey;
  label: string;
  tone?: Tone;
  className?: string;
}) {
  const quiet = status === 'staging' || status === 'unreleased';
  const colour =
    tone === 'band' ? (quiet ? 'text-band-muted' : 'text-band-text') : quiet ? 'text-muted' : 'text-ink';
  return (
    <span className={cx('inline-flex items-center gap-2 text-label', colour, className)}>
      <StatusGlyph status={status} tone={tone} />
      {label}
    </span>
  );
}
