'use client';

import { useCallback, useSyncExternalStore, ViewTransition, type ReactNode } from 'react';

export function useMedia(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const mql = window.matchMedia(query);
      mql.addEventListener('change', onChange);
      return () => mql.removeEventListener('change', onChange);
    },
    [query]
  );
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false
  );
}

/** Gives the child `view-transition-name: <name>` (the card → case-study morph) only while `media` matches. */
export default function MorphName({ name, media, children }: { name: string; media: string; children: ReactNode }) {
  const on = useMedia(media);
  return (
    <ViewTransition name={on ? name : undefined} share="morph" default="none">
      {children}
    </ViewTransition>
  );
}
