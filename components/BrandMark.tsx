import { cx } from '@/lib/cx';

/**
 * The AFM mark, drawn inline: ink square, paper corner brackets, outlined
 * Newsreader "A". Same geometry as public/images/brand/logo-mark.svg, but
 * coloured by tokens (so print and the Tinta palette follow) and with no
 * image request. Decorative: the visible "AFM Studio" text names the link.
 * `register` makes the brackets settle once (the 404 page).
 */
export default function BrandMark({ className, register = false }: { className?: string; register?: boolean }) {
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      focusable="false"
      className={cx('shrink-0', register && 'bm-register', className)}
    >
      <rect width="64" height="64" rx="2.5" className="fill-ink" />
      <g fill="none" strokeWidth="2.4" strokeLinecap="square" className="stroke-paper">
        <path className="bm-b bm-tl" d="M8 17V8h9" />
        <path className="bm-b bm-tr" d="M47 8h9v9" />
        <path className="bm-b bm-bl" d="M8 47v9h9" />
        <path className="bm-b bm-br" d="M47 56h9v-9" />
      </g>
      <path
        className="fill-paper"
        d="M25.93 35.59V34.18H36.81V35.59ZM41.46 42.15 43.87 42.99V43.59H34.85V42.99L37.62 42.18L30.21 24.8L31.04 24.75L24.2 42.16L26.91 42.99V43.59H20.13V42.99L22.57 42.15L30.99 21.41H32.48Z"
      />
    </svg>
  );
}
