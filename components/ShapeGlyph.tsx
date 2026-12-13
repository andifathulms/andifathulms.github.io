import type { ReactNode } from 'react';

/**
 * One line glyph per problem shape, for the lab map rows. Drawn in the folio
 * marks' stroke (1.25 on a 24 grid, square ends), ink only, never filled
 * except the die's pips. Decorative: the row title says the same thing.
 */
const GLYPHS: Record<string, ReactNode> = {
  // Three steps, the record handed from one to the next.
  workflow: (
    <>
      <rect x="2.5" y="3.5" width="6" height="6" />
      <rect x="15.5" y="3.5" width="6" height="6" />
      <rect x="9" y="14.5" width="6" height="6" />
      <path d="M8.5 6.5h7M18.5 9.5v8H15M5.5 9.5v8H9" />
    </>
  ),
  // A folded map.
  data: <path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20zM9 4v13.5M15 6.5V20" />,
  // A calculator.
  tool: (
    <>
      <rect x="5" y="2.5" width="14" height="19" />
      <path d="M8 6h8v3.5H8zM8.5 13h1M11.5 13h1M14.5 13h1M8.5 17h1M11.5 17h1M14.5 17h1" />
    </>
  ),
  // An open book.
  explainer: <path d="M12 6.5C10 5 7 4.5 3 4.5v14c4 0 7 .5 9 2 2-1.5 5-2 9-2v-14c-4 0-7 .5-9 2zM12 6.5v14" />,
  // A die showing three.
  game: (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="2" />
      <circle cx="8" cy="8" r="1.25" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.25" fill="currentColor" stroke="none" />
      <circle cx="16" cy="16" r="1.25" fill="currentColor" stroke="none" />
    </>
  ),
};

export default function ShapeGlyph({ shape, className = 'size-7' }: { shape: string; className?: string }) {
  const glyph = GLYPHS[shape];
  if (!glyph) return null;
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.25}
      strokeLinecap="square"
      strokeLinejoin="miter"
      className={className}
    >
      {glyph}
    </svg>
  );
}
