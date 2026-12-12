'use client';

import type { ReactNode } from 'react';
import { usePathname } from '@/i18n/navigation';

export type BackCoverVariant = 'home' | 'work' | 'page' | 'minimal';

export function variantFor(pathname: string): BackCoverVariant {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  if (path === '' || path === '/') return 'home';
  if (path === '/contact') return 'minimal';
  if (path === '/work' || path.startsWith('/work/')) return 'work';
  return 'page';
}

/**
 * The layout renders every variant on the server (BackCover.tsx); this picks
 * the one for the current path. Static export prerenders each page with its
 * own pathname, so the HTML is right before JavaScript, and client-side
 * navigation switches variants without a request.
 */
export default function BackCoverSwitch({ variants }: { variants: Record<BackCoverVariant, ReactNode> }) {
  const pathname = usePathname();
  return (
    <footer
      id="site-footer"
      data-site-chrome
      data-tone="band"
      className="mt-section bg-band text-band-muted"
    >
      {variants[variantFor(pathname)]}
    </footer>
  );
}
