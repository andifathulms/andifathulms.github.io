import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react';
import { Link } from '@/i18n/navigation';
import { cx } from '@/lib/cx';

export type ButtonVariant = 'primary' | 'secondary' | 'quiet';
export type ButtonSize = 'sm' | 'md' | 'lg';
export type Tone = 'paper' | 'band';

const BASE =
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-control border font-sans font-medium leading-none no-underline ' +
  'transition-[background-color,border-color,color,translate] duration-(--dur-hover) ease-standard active:translate-y-px';

const HEIGHT: Record<ButtonSize, string> = {
  sm: 'min-h-touch text-small',
  md: 'min-h-touch text-ui',
  lg: 'min-h-12 text-ui',
};
const PADDING: Record<ButtonSize, string> = { sm: 'px-4', md: 'px-5', lg: 'px-6' };

const LOOK: Record<Tone, Record<ButtonVariant, string>> = {
  paper: {
    primary: 'border-transparent bg-ink text-on-ink hover:bg-ink-hover',
    secondary: 'border-ink bg-transparent text-ink hover:bg-sunk',
    quiet: 'border-transparent bg-transparent text-ink underline-offset-[0.22em] hover:underline',
  },
  band: {
    primary: 'border-transparent bg-band-text text-band hover:bg-sheet',
    secondary: 'border-control-band bg-transparent text-band-text hover:border-band-text hover:bg-band-raised',
    quiet: 'border-transparent bg-transparent text-band-text underline-offset-[0.22em] hover:underline',
  },
};

/**
 * Class string for a button-shaped control. One `primary` per screen (the
 * page's single filled element); everything else is secondary or quiet.
 * Client components that render their own <button>/<Link> use this directly.
 */
export function buttonClasses({
  variant = 'primary',
  size = 'md',
  tone = 'paper',
  block = false,
}: { variant?: ButtonVariant; size?: ButtonSize; tone?: Tone; block?: boolean } = {}): string {
  return cx(BASE, HEIGHT[size], variant === 'quiet' ? 'px-2' : PADDING[size], LOOK[tone][variant], block && 'w-full');
}

/**
 * True for a path inside this app that next-intl should prefix with the
 * locale. Static files (/CV_….pdf, /og/x.png) and other origins are not.
 */
export function isAppPath(href: string): boolean {
  if (!href.startsWith('/') || href.startsWith('//')) return false;
  const path = href.split(/[?#]/)[0];
  return !/\.[a-z0-9]{2,5}$/i.test(path);
}

type Common = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  tone?: Tone;
  /** Full width. */
  block?: boolean;
  className?: string;
  children: ReactNode;
};
type AsLink = Common &
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'className' | 'children' | 'href'> & {
    href: string;
    /** React view-transition types for this navigation (app paths only). */
    transitionTypes?: string[];
  };
type AsButton = Common & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className' | 'children'> & { href?: undefined };

/**
 * A button or a link that looks like one. With `href`: an app path becomes a
 * locale-aware <Link> (default prefetch; use HoverPrefetchLink +
 * buttonClasses() inside long lists), anything else a plain <a> in the same
 * tab. Without `href`: a <button type="button">.
 */
export function Button(props: AsLink | AsButton) {
  if (props.href !== undefined) {
    const { variant, size, tone, block, className, children, href, transitionTypes, ...rest } = props;
    const classes = cx(buttonClasses({ variant, size, tone, block }), className);
    if (isAppPath(href)) {
      return (
        <Link href={href} transitionTypes={transitionTypes} className={classes} {...rest}>
          {children}
        </Link>
      );
    }
    return (
      <a href={href} className={classes} {...rest}>
        {children}
      </a>
    );
  }
  const { variant, size, tone, block, className, children, type = 'button', ...rest } = props;
  return (
    <button type={type} className={cx(buttonClasses({ variant, size, tone, block }), className)} {...rest}>
      {children}
    </button>
  );
}
