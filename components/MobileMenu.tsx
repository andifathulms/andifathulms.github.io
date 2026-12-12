'use client';

import { useEffect, useRef, type RefObject } from 'react';
import { useTranslations } from 'next-intl';
import { cx } from '@/lib/cx';
import HoverPrefetchLink from './HoverPrefetchLink';
import LocaleSwitcher from './LocaleSwitcher';
import { buttonClasses } from './ui/Button';
import type { ContactLinks, CurrentFor } from './Header';

/**
 * Below 900px: a full sheet under the header (DESIGN-SPEC §6.11). Modal
 * while open: Escape closes it and returns focus to the toggle, Tab cycles
 * toggle → sheet → toggle, the page behind is inert and doesn't scroll.
 * It enters with the `sheet` motion (#mobile-nav in globals.css) and leaves
 * at once.
 */
export default function MobileMenu({
  items,
  currentFor,
  links,
  availability,
  onClose,
  toggleRef,
}: {
  items: { href: string; label: string }[];
  currentFor: CurrentFor;
  links: ContactLinks;
  availability: string;
  onClose: () => void;
  toggleRef: RefObject<HTMLButtonElement | null>;
}) {
  const t = useTranslations('nav');
  const ta = useTranslations('a11y');
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const focusables = () => Array.from(root.querySelectorAll<HTMLElement>('a[href], button:not([disabled])'));

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        toggleRef.current?.focus();
        return;
      }
      if (e.key !== 'Tab') return;
      const cycle = [toggleRef.current, ...focusables()].filter((el): el is HTMLElement => el !== null);
      if (cycle.length === 0) return;
      const first = cycle[0];
      const last = cycle[cycle.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    focusables()[0]?.focus();
    // inert removes the page behind from focus AND from the accessibility tree.
    const behind = [document.getElementById('main'), document.getElementById('site-footer')];
    behind.forEach((el) => el?.setAttribute('inert', ''));
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      behind.forEach((el) => el?.removeAttribute('inert'));
    };
  }, [onClose, toggleRef]);

  return (
    <nav
      ref={ref}
      id="mobile-nav"
      aria-label={ta('main_nav')}
      className="fixed inset-x-0 bottom-0 top-header z-40 overflow-y-auto bg-paper nav:hidden"
    >
      <div className="mx-auto flex min-h-full w-full max-w-page flex-col px-gutter pb-8 pt-4">
        <ul className="border-t border-ink">
          {items.map(({ href, label }) => {
            const current = currentFor(href);
            return (
              <li key={href}>
                <HoverPrefetchLink
                  href={href}
                  aria-current={current}
                  onClick={onClose}
                  className={cx(
                    'flex min-h-14 items-center border-b border-l-2 border-b-line pl-4 font-heading text-[1.875rem] leading-tight text-ink no-underline',
                    current ? 'border-l-ink' : 'border-l-transparent'
                  )}
                >
                  {label}
                </HoverPrefetchLink>
              </li>
            );
          })}
        </ul>

        <div className="mt-8 grid gap-3">
          <HoverPrefetchLink href="/cv" onClick={onClose} className={buttonClasses({ size: 'lg', block: true })}>
            {t('view_cv')}
          </HoverPrefetchLink>
          <a href={links.mailto} className={buttonClasses({ variant: 'secondary', size: 'lg', block: true })}>
            {t('email')}
          </a>
          <a href={links.whatsapp} className={buttonClasses({ variant: 'secondary', size: 'lg', block: true })}>
            {t('whatsapp')}
          </a>
        </div>

        <LocaleSwitcher variant="segmented" className="mt-6" />

        <p className="mt-auto flex items-center gap-2 pt-8 text-small text-muted">
          <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-live" />
          {availability}
        </p>
      </div>
    </nav>
  );
}
