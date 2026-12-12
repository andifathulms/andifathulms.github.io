'use client';

import { useState, type ComponentProps } from 'react';
import { Link } from '@/i18n/navigation';

type Props = Omit<ComponentProps<typeof Link>, 'prefetch'>;

/**
 * A locale-aware Link that prefetches on intent (pointer over it, focus,
 * touch) instead of on sight. Use it for every card grid, list, register row
 * and map link; keep the default Link for the header nav. prefetch={false}
 * alone would also disable hover prefetch, so the prop flips to null (the
 * default) once intent shows. Pattern:
 * node_modules/next/dist/docs/01-app/02-guides/prefetching.md.
 */
export default function HoverPrefetchLink({ onPointerEnter, onFocus, onTouchStart, ...props }: Props) {
  const [active, setActive] = useState(false);
  return (
    <Link
      {...props}
      prefetch={active ? null : false}
      onPointerEnter={(e) => {
        setActive(true);
        onPointerEnter?.(e);
      }}
      onFocus={(e) => {
        setActive(true);
        onFocus?.(e);
      }}
      onTouchStart={(e) => {
        setActive(true);
        onTouchStart?.(e);
      }}
    />
  );
}
