import type { HTMLAttributes, ReactNode } from 'react';
import { cx } from '@/lib/cx';

type Tag = 'div' | 'section' | 'header' | 'footer' | 'nav' | 'article' | 'aside';

/**
 * The one page width: 1200px of content plus the gutter on each side
 * (20px at 390, 48px at 1440). Header, sections and footer all use it, so
 * every left edge lines up.
 */
export function Container({
  as: Tag = 'div',
  className,
  children,
  ...rest
}: { as?: Tag; className?: string; children: ReactNode } & Omit<HTMLAttributes<HTMLElement>, 'className' | 'children'>) {
  return (
    <Tag className={cx('mx-auto w-full max-w-page px-gutter', className)} {...rest}>
      {children}
    </Tag>
  );
}
