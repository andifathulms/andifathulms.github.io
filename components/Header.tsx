'use client';

import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { Link, usePathname } from '@/i18n/navigation';
import LocaleSwitcher from './LocaleSwitcher';
import CommandPalette, { type PaletteProject } from './CommandPalette';
import { useEffect, useRef, useState } from 'react';

export default function Header({ projects }: { projects: PaletteProject[] }) {
  const t = useTranslations('nav');
  const ta = useTranslations('a11y');
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  const navLinks = [
    { href: '/work', label: t('work') },
    { href: '/lab', label: t('lab') },
    { href: '/about', label: t('about') },
    { href: '/cv', label: t('cv') },
  ];
  // trailingSlash: true makes usePathname() return '/about/'. Compare without
  // the slash, or nothing ever matches.
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  // Case studies of both tracks live at /work/<slug>. Mark the index of the
  // project's own track: Work for government systems, Lab for the rest.
  const caseSlug = path.startsWith('/work/') ? path.slice('/work/'.length) : null;
  const caseTrack = caseSlug ? projects.find((p) => p.slug === caseSlug)?.track : undefined;
  const currentFor = (href: string): 'page' | 'true' | undefined => {
    if (path === href) return 'page';
    if (caseTrack === 'government' && href === '/work') return 'true';
    if (caseTrack === 'lab' && href === '/lab') return 'true';
    return undefined;
  };
  const contactActive = path === '/contact';
  const palettePages = [
    { href: '/', label: 'AFM Studio' },
    ...navLinks,
    { href: '/contact', label: t('contact') },
  ];

  // While the mobile menu is open it behaves as a modal surface: Escape
  // closes it, Tab cycles inside it, the page underneath doesn't scroll, and
  // focus returns to the toggle on close. (Nav links close it via onClick.)
  useEffect(() => {
    if (!menuOpen) return;

    const focusables = () =>
      Array.from(
        menuRef.current?.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled])'
        ) ?? []
      );

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        toggleRef.current?.focus();
        return;
      }
      if (e.key !== 'Tab') return;

      // The toggle sits outside the nav but is part of the modal surface, so
      // the cycle runs toggle → nav items → toggle.
      const items = [toggleRef.current, ...focusables()].filter(
        (el): el is HTMLElement => el !== null
      );
      if (items.length === 0) return;

      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;

      if (e.shiftKey && active === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };

    focusables()[0]?.focus();

    // Tab is trapped above, but without inert the page behind stays in the
    // accessibility tree — a screen reader's virtual cursor could still read
    // it while the menu claimed to be modal. `inert` is native and removes
    // both focus and AT access in one attribute.
    const behind = [document.getElementById('main'), document.querySelector('footer')];
    behind.forEach((el) => el?.setAttribute('inert', ''));

    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      behind.forEach((el) => el?.removeAttribute('inert'));
    };
  }, [menuOpen]);

  return (
    <header id="site-header" className="fixed top-0 left-0 right-0 z-50 border-b border-line bg-navy/90 backdrop-blur-sm">
      <div className="max-w-page mx-auto px-gutter h-16 flex items-center">
        <Link
          href="/"
          className="group flex min-h-touch items-center gap-2.5 font-heading text-lead font-normal text-cream transition-colors hover:text-gold"
          aria-label="AFM Studio — Andi Fathul Mukminin"
        >
          <Image
            src="/images/brand/logo-mark.svg"
            alt=""
            aria-hidden="true"
            width={32}
            height={32}
            priority
            className="h-8 w-8 rounded-[7px] transition-transform group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          />
          AFM Studio
        </Link>

        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-7 ml-auto" aria-label={ta('main_nav')}>
          {navLinks.map(({ href, label }) => {
            const current = currentFor(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={current}
                className={`nav-link inline-flex min-h-touch items-center text-sm transition-colors ${
                  current ? 'text-cream' : 'text-text-muted hover:text-cream'
                }`}
              >
                {label}
              </Link>
            );
          })}
          <Link
            href="/contact"
            aria-current={contactActive ? 'page' : undefined}
            className="inline-flex min-h-touch items-center rounded-control bg-gold px-4 text-sm font-medium text-navy transition-colors hover:bg-gold/90"
          >
            {t('contact')}
          </Link>
          <LocaleSwitcher />
        </nav>

        {/* One palette instance for every width — two would each bind ⌘K.
            On mobile it sits beside the menu button. */}
        <div className="ml-auto flex items-center gap-3 md:ml-5">
          <CommandPalette projects={projects} pages={palettePages} />
        <button
          ref={toggleRef}
          className="md:hidden inline-flex h-11 w-11 items-center justify-center rounded text-text-muted hover:text-cream transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label={menuOpen ? ta('close_menu') : ta('open_menu')}
          aria-expanded={menuOpen}
          aria-controls="mobile-nav"
        >
          {menuOpen ? (
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M5 5L15 15M15 5L5 15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          ) : (
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M3 6H17M3 10H17M3 14H17" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          )}
        </button>
        </div>
      </div>

      {/* Mobile nav */}
      {menuOpen && (
        <nav
          ref={menuRef}
          id="mobile-nav"
          aria-label={ta('main_nav')}
          className="md:hidden border-t border-line bg-navy px-gutter py-4 flex flex-col gap-4"
        >
          {[...navLinks, { href: '/contact', label: t('contact') }].map(({ href, label }) => {
            const current = href === '/contact' ? (contactActive ? 'page' : undefined) : currentFor(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={current}
                className={`min-h-touch inline-flex items-center text-base transition-colors ${
                  current ? 'text-gold' : 'text-text-muted'
                }`}
                onClick={() => setMenuOpen(false)}
              >
                {label}
              </Link>
            );
          })}
          <LocaleSwitcher />
        </nav>
      )}
    </header>
  );
}
