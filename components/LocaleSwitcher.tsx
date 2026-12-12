'use client';

import { useLocale, useTranslations } from 'next-intl';
import { usePathname } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { cx } from '@/lib/cx';
import HoverPrefetchLink from './HoverPrefetchLink';

const LANGUAGE_KEY = { en: 'language_en', id: 'language_id' } as const;

/**
 * Links to the same page in the other language.
 * - short (header): EN / ID
 * - full (back cover, on the band): English  Bahasa Indonesia
 * - segmented (mobile menu): two equal halves, the current one pressed in
 */
export default function LocaleSwitcher({
  variant = 'short',
  tone = 'paper',
  className,
}: {
  variant?: 'short' | 'full' | 'segmented';
  tone?: 'paper' | 'band';
  className?: string;
}) {
  const locale = useLocale();
  const pathname = usePathname();
  const ta = useTranslations('a11y');

  const links = routing.locales.map((l) => {
    const current = l === locale;
    const language = ta(LANGUAGE_KEY[l]);
    return {
      l,
      current,
      text: variant === 'short' ? l.toUpperCase() : language,
      props: {
        href: pathname,
        locale: l,
        lang: l,
        hrefLang: l,
        'aria-current': current ? ('true' as const) : undefined,
        // "EN" reads as two letters; the name says which language it is.
        'aria-label': variant === 'short' ? (current ? language : ta('switch_to', { language })) : undefined,
      },
    };
  });

  if (variant === 'segmented') {
    return (
      <div className={cx('grid grid-cols-2 rounded-control border border-control', className)}>
        {links.map(({ l, current, text, props }) => (
          <HoverPrefetchLink
            key={l}
            {...props}
            className={cx(
              'relative inline-flex min-h-12 items-center justify-center px-3 text-small no-underline',
              current
                ? 'bg-sunk font-medium text-ink after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-ink'
                : 'text-muted hover:text-ink'
            )}
          >
            {text}
          </HoverPrefetchLink>
        ))}
      </div>
    );
  }

  if (variant === 'full') {
    return (
      <span className={cx('inline-flex flex-wrap items-center gap-x-2', className)}>
        {links.map(({ l, current, text, props }) => (
          <HoverPrefetchLink
            key={l}
            {...props}
            className={cx(
              'inline-flex min-h-touch items-center px-2',
              tone === 'band'
                ? current
                  ? 'text-band-text underline decoration-2 underline-offset-[0.3em]'
                  : 'text-band-muted no-underline hover:text-band-text'
                : current
                  ? 'text-ink underline decoration-2 underline-offset-[0.3em]'
                  : 'text-subtle no-underline hover:text-ink'
            )}
          >
            {text}
          </HoverPrefetchLink>
        ))}
      </span>
    );
  }

  return (
    <div className={cx('flex items-center text-small font-medium', className)}>
      {links.map(({ l, current, text, props }, i) => (
        <span key={l} className="flex items-center">
          {i > 0 && (
            <span aria-hidden="true" className="text-line-strong">
              /
            </span>
          )}
          <HoverPrefetchLink
            {...props}
            className={cx(
              'inline-flex min-h-touch min-w-touch items-center justify-center',
              current
                ? 'text-ink underline decoration-2 underline-offset-[0.35em]'
                : 'text-subtle no-underline hover:text-ink'
            )}
          >
            {text}
          </HoverPrefetchLink>
        </span>
      ))}
    </div>
  );
}
