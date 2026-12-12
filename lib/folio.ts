/**
 * The folio mark: the four corner brackets of the AFM logo, read as a
 * printer's crop marks. One 120-unit tile; arms 12, inset 10. Pure.
 */
export const FOLIO_TILE = 120;
export const FOLIO_PATH = 'M10 22V10h12M98 10h12v12M10 98v12h12M98 110h12V98';

/** FNV-1a, 32-bit. Stable across builds and platforms. */
export function slugHash(slug: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < slug.length; i++) {
    h ^= slug.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Where a project's pattern starts inside its tile, so no two covers line up. */
export function folioOffset(slug: string, tile: number): { x: number; y: number } {
  const h = slugHash(slug);
  return { x: h % tile, y: (h >>> 16) % tile };
}

/**
 * A standalone SVG of folio marks filling width × height, for next/og (which
 * takes images, not CSS). Stroke colour and opacity are explicit because an
 * <img> can't inherit currentColor.
 */
export function folioSvg({
  width,
  height,
  tile,
  slug,
  color,
  opacity,
}: {
  width: number;
  height: number;
  tile: number;
  slug: string;
  color: string;
  opacity: number;
}): string {
  const s = tile / FOLIO_TILE;
  const { x: ox, y: oy } = folioOffset(slug, tile);
  let d = '';
  for (let y = oy - tile; y < height; y += tile) {
    for (let x = ox - tile; x < width; x += tile) {
      const p = (n: number) => +(n * s).toFixed(2);
      d +=
        `M${x + p(10)} ${y + p(22)}V${y + p(10)}h${p(12)}` +
        `M${x + p(98)} ${y + p(10)}h${p(12)}v${p(12)}` +
        `M${x + p(10)} ${y + p(98)}v${p(12)}h${p(12)}` +
        `M${x + p(98)} ${y + p(110)}h${p(12)}V${y + p(98)}`;
    }
  }
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">` +
    `<path d="${d}" fill="none" stroke="${color}" stroke-opacity="${opacity}" stroke-width="1.25" stroke-linecap="square"/></svg>`
  );
}
