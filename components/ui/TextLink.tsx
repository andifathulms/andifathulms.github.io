import type { AnchorHTMLAttributes, ReactNode } from 'react';
import { Link } from '@/i18n/navigation';
import { cx } from '@/lib/cx';
import { Arrow } from './Arrow';
import { isAppPath, type Tone } from './Button';

/**
 * Links are underlined ink: 1px at 45%, full and 2px on hover. No hue means
 * "click" on this site; the underline does.
 */
export function textLinkClasses({ tone = 'paper', medium = false }: { tone?: Tone; medium?: boolean } = {}): string {
  return cx(
    'underline decoration-1 underline-offset-[0.22em] transition-[text-decoration-color] duration-(--dur-hover) ease-standard hover:decoration-2',
    tone === 'band'
      ? 'text-band-text decoration-band-text/45 hover:decoration-band-text'
      : 'text-ink decoration-ink/45 hover:decoration-ink',
    medium && 'font-medium'
  );
}

/**
 * An inline text link. `arrow` only for "Read the case study"-style primary
 * text links and back/previous links (DESIGN-SPEC §7.1 rule 6).
 */
export function TextLink({
  href,
  arrow,
  tone,
  medium,
  className,
  children,
  transitionTypes,
  ...rest
}: Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'className' | 'children'> & {
  href: string;
  arrow?: 'forward' | 'back';
  tone?: Tone;
  medium?: boolean;
  className?: string;
  children: ReactNode;
  transitionTypes?: string[];
}) {
  const classes = cx(textLinkClasses({ tone, medium }), arrow && 'group', className);
  const content =
    arrow === 'back' ? (
      <>
        <Arrow direction="back" /> {children}
      </>
    ) : arrow === 'forward' ? (
      <>
        {children} <Arrow />
      </>
    ) : (
      children
    );
  if (isAppPath(href)) {
    return (
      <Link href={href} transitionTypes={transitionTypes} className={classes} {...rest}>
        {content}
      </Link>
    );
  }
  return (
    <a href={href} className={classes} {...rest}>
      {content}
    </a>
  );
}
