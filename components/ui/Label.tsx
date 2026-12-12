import type { ReactNode } from 'react';
import { cx } from '@/lib/cx';
import type { Tone } from './Button';

type Tag = 'span' | 'p' | 'dt' | 'div' | 'h2' | 'h3';

/**
 * The 14px label: dt, column heads, status lines, captions' meta. Sentence
 * case, never uppercase or letter-spaced, never mono. `strong` is the 600 ink
 * variant for "On screen", "Key decisions", "In numbers".
 */
export function Label({
  as: Tag = 'span',
  tone = 'paper',
  strong = false,
  id,
  className,
  children,
}: {
  as?: Tag;
  tone?: Tone;
  strong?: boolean;
  id?: string;
  className?: string;
  children: ReactNode;
}) {
  const colour =
    tone === 'band' ? (strong ? 'text-band-text' : 'text-band-subtle') : strong ? 'text-ink' : 'text-subtle';
  return (
    <Tag id={id} className={cx('font-sans text-label', strong && 'font-semibold', colour, className)}>
      {children}
    </Tag>
  );
}
