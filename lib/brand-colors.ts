/**
 * Kertas palette as hex, for next/og only (app/og/[file]/route.tsx), which
 * can't read CSS variables. Components use Tailwind token classes, never these.
 * scripts/check-content.mjs fails the build if a value here differs from the
 * matching --color-<kebab-name> in the @theme block of app/globals.css.
 */
export const BRAND = {
  paper: '#F3F3F0',
  sheet: '#FFFFFF',
  band: '#16191C',
  line: '#D5D7D2',
  lineBand: '#343A3F',
  ink: '#111416',
  muted: '#4D5458',
  subtle: '#5E666A',
  bandText: '#F3F3F0',
  bandMuted: '#B4B9BB',
  bandSubtle: '#9AA0A3',
  gov: '#8E2A3B',
  lab: '#0B6A61',
} as const;
