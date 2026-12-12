'use client';

import { useSyncExternalStore } from 'react';
import { PROFILE } from '@/lib/profile';

const formatters = new Map<string, Intl.DateTimeFormat>();

function now(locale: string): string {
  let f = formatters.get(locale);
  if (!f) {
    // en-GB gives 14:05, id-ID gives 14.05: each locale's own convention.
    f = new Intl.DateTimeFormat(locale === 'id' ? 'id-ID' : 'en-GB', {
      timeZone: PROFILE.timeZone,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    formatters.set(locale, f);
  }
  return f.format(new Date());
}

function subscribe(onChange: () => void) {
  const id = window.setInterval(onChange, 15_000);
  return () => window.clearInterval(id);
}

/**
 * The current time in Nusantara (WITA, UTC+8). The server renders an empty
 * <time> (a static build can't know the visitor's "now"), the client fills it
 * after hydration, so there's no mismatch. Text never animates.
 */
export default function LocalTime({ locale }: { locale: string }) {
  const time = useSyncExternalStore(subscribe, () => now(locale), () => '');
  return <time className="tabular-nums">{time}</time>;
}
