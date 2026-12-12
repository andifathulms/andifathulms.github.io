import { cx } from '@/lib/cx';

const CORNERS = ['tl', 'tr', 'bl', 'br'] as const;

/**
 * Four crop marks around the nearest positioned ancestor (which must not clip).
 * - mode 'always': 18px arms, 14px outside the frame (exhibit and hero plates).
 * - mode 'hover': 12px arms, 10px outside, hidden until the parent .group is
 *   hovered or holds focus, then they step 4px inward (the `mark` hover).
 *   Hidden below 640px.
 * - register: settle onto the plate once per tab (the page's one on-load moment).
 * - hideBelowSm: hide 'always' marks below 640px (the case hero goes edge to edge there).
 */
export function FolioMarks({
  mode = 'always',
  register = false,
  tone = 'paper',
  hideBelowSm = false,
}: {
  mode?: 'always' | 'hover';
  register?: boolean;
  tone?: 'paper' | 'band';
  hideBelowSm?: boolean;
}) {
  return (
    <>
      {CORNERS.map((c) => (
        <span
          key={c}
          aria-hidden="true"
          className={cx(
            'fm',
            `fm-${c}`,
            mode === 'hover' && 'fm-hover',
            register && 'fm-register',
            tone === 'band' && 'fm-band',
            hideBelowSm && 'fm-sm-hide'
          )}
        />
      ))}
    </>
  );
}
