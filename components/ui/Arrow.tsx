import { cx } from '@/lib/cx';

/**
 * → or ←, sliding 3px on hover/focus of the nearest .group. Only on
 * "Read the case study"-style text links, the next card and back/previous
 * links (DESIGN-SPEC §7.1 rule 6). An inline-block, so a parent's underline
 * doesn't run under it.
 */
export function Arrow({ direction = 'forward', className }: { direction?: 'forward' | 'back'; className?: string }) {
  return (
    <span aria-hidden="true" className={cx(direction === 'back' ? 'arrow-back' : 'arrow', className)}>
      {direction === 'back' ? '←' : '→'}
    </span>
  );
}
