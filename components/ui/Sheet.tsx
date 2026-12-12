import type { HTMLAttributes, ReactNode } from 'react';
import { cx } from '@/lib/cx';

type Tag = 'div' | 'article' | 'section' | 'aside' | 'li';

/**
 * A white sheet on paper. White on paper is 1.11:1 and dissolves, so a sheet
 * ALWAYS has a 1px line border. `interactive` (the sheet is or contains the
 * card link) moves the border to `control` on hover and keyboard focus.
 * Square corners. Never put a sheet inside a sheet.
 */
export function Sheet({
  as: Tag = 'div',
  interactive = false,
  className,
  children,
  ...rest
}: { as?: Tag; interactive?: boolean; className?: string; children: ReactNode } & Omit<
  HTMLAttributes<HTMLElement>,
  'className' | 'children'
>) {
  return (
    <Tag
      className={cx(
        'border border-line bg-sheet',
        interactive && 'transition-colors duration-(--dur-hover) ease-standard hover:border-control focus-within:border-control',
        className
      )}
      {...rest}
    >
      {children}
    </Tag>
  );
}
