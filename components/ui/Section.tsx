import type { ReactNode } from 'react';
import { cx } from '@/lib/cx';
import { Container } from './Container';

/**
 * A page section: --section (64 → 104px) above it, content in the Container.
 * `rule` draws a hairline across the content width (not the gutters) at the
 * top. Lists and tables inside open with their own 1px ink rule.
 */
export function Section({
  id,
  labelledBy,
  rule = false,
  className,
  innerClassName,
  children,
}: {
  id?: string;
  /** id of the section's h2, for aria-labelledby. */
  labelledBy?: string;
  rule?: boolean;
  className?: string;
  innerClassName?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={labelledBy} className={cx('pt-section', className)}>
      <Container>
        <div className={cx(rule && 'border-t border-line pt-8', innerClassName)}>{children}</div>
      </Container>
    </section>
  );
}
