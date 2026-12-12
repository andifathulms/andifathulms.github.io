'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Link, usePathname } from '@/i18n/navigation';
import { cx } from '@/lib/cx';
import BrandMark from './BrandMark';
import CommandPalette from './CommandPalette';
import LocaleSwitcher from './LocaleSwitcher';
import MobileMenu from './MobileMenu';
import { buttonClasses } from './ui/Button';
import { CloseIcon, MenuIcon } from './ui/icons';

/** mailto: and wa.me links with the prefilled subject/message (built in the layout). */
export interface ContactLinks {
  mailto: string;
  whatsapp: string;
}

export type CurrentFor = (href: string) => 'page' | 'true' | undefined;

export default function Header({
  projectCount,
  govSlugs,
  links,
  availability,
}: {
  projectCount: number;
  govSlugs: string[];
  links: ContactLinks;
  availability: string;
}) {
  const t = useTranslations('nav');
  const ta = useTranslations('a11y');
  const pathname = usePathname();
  const locale = useLocale();

  // The menu is open "at" one page. Navigating (or switching language)
  // changes `here`, which closes it without an effect.
  const here = `${locale}:${pathname}`;
  const [openAt, setOpenAt] = useState<string | null>(null);
  const menuOpen = openAt === here;
  const toggleRef = useRef<HTMLButtonElement>(null);
  const closeMenu = useCallback(() => setOpenAt(null), []);

  // Close the sheet if the viewport grows past the nav breakpoint.
  useEffect(() => {
    if (!menuOpen) return;
    const mq = window.matchMedia('(min-width: 56.25rem)');
    const onChange = () => {
      if (mq.matches) setOpenAt(null);
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [menuOpen]);

  // trailingSlash: true makes usePathname() return '/about/'. Compare without
  // the slash. Case studies of both tracks live at /work/<slug>: mark the
  // index of the project's own track.
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  const caseSlug = path.startsWith('/work/') ? path.slice('/work/'.length) : null;
  const caseTrack = caseSlug ? (govSlugs.includes(caseSlug) ? 'government' : 'lab') : undefined;
  const currentFor: CurrentFor = (href) => {
    if (path === href) return 'page';
    if (caseTrack === 'government' && href === '/work') return 'true';
    if (caseTrack === 'lab' && href === '/lab') return 'true';
    return undefined;
  };

  const nav = [
    { href: '/work', label: t('work') },
    { href: '/lab', label: t('lab') },
    { href: '/about', label: t('about') },
    { href: '/cv', label: t('cv') },
  ];
  const all = [...nav, { href: '/contact', label: t('contact') }];
  const palettePages = [{ href: '/', label: t('home') }, ...all];

  return (
    <header
      id="site-header"
      data-site-chrome
      data-menu-open={menuOpen ? '' : undefined}
      // Anchored during view transitions (globals.css): the page moves, the header doesn't.
      className="site-header sticky top-0 z-50 bg-paper [view-transition-name:site-header]"
    >
      <div className="mx-auto flex h-header w-full max-w-page items-center gap-4 px-gutter">
        <Link
          href="/"
          className="-ml-1 inline-flex min-h-touch shrink-0 items-center gap-2.5 px-1 text-ink no-underline"
        >
          <BrandMark className="size-7" />
          <span className="font-heading text-[1.1875rem] font-[450] leading-none">AFM Studio</span>
        </Link>

        <nav aria-label={ta('main_nav')} className="ml-auto hidden items-center nav:flex">
          {nav.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              aria-current={currentFor(href)}
              className="nav-item inline-flex min-h-touch items-center px-3 text-small font-medium text-ink no-underline"
            >
              {label}
            </Link>
          ))}
          <Link
            href="/contact"
            aria-current={currentFor('/contact')}
            className={cx(buttonClasses({ variant: 'secondary', size: 'sm' }), 'ml-2 aria-[current=page]:bg-sunk')}
          >
            {t('contact')}
          </Link>
        </nav>

        <div className="ml-auto flex items-center gap-1 nav:ml-2 nav:gap-2">
          {/* One palette instance for every width: two would each bind ⌘K. */}
          <CommandPalette projectCount={projectCount} pages={palettePages} links={links} />
          <div className="hidden nav:block">
            <LocaleSwitcher />
          </div>
          <button
            ref={toggleRef}
            type="button"
            onClick={() => setOpenAt(menuOpen ? null : here)}
            aria-label={menuOpen ? ta('close_menu') : ta('open_menu')}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            className="inline-flex size-11 items-center justify-center rounded-control text-ink transition-colors hover:bg-sunk nav:hidden"
          >
            {menuOpen ? <CloseIcon className="size-5.5" /> : <MenuIcon className="size-5.5" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <MobileMenu
          items={all}
          currentFor={currentFor}
          links={links}
          availability={availability}
          onClose={closeMenu}
          toggleRef={toggleRef}
        />
      )}
    </header>
  );
}
