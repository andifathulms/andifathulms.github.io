import { Fragment } from 'react';
import HoverPrefetchLink from './HoverPrefetchLink';
import ShapeGlyph from './ShapeGlyph';
import { TextLink } from './ui/TextLink';

export interface LabMapRow {
  key: string;
  label: string;
  desc: string;
  count: number;
  examples: { slug: string; title: string }[];
  /** "Plus 7 of the government systems above", or null. */
  also: string | null;
  /** "All 30" link, or null when count ≤ 4. */
  all: { href: string; label: string } | null;
}

/**
 * The lab as five rows by problem shape (DESIGN-SPEC §5.7), each with its line
 * glyph: no thumbnails, no arrows, no government titles.
 */
export default function LabMap({
  title,
  deck,
  rows,
  foot,
}: {
  title: string;
  deck: string;
  rows: LabMapRow[];
  foot: { text: string; href: string; label: string };
}) {
  return (
    <section aria-labelledby="map-h" className="mt-(--section)">
      <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
        <h2 id="map-h" className="font-heading text-h2 text-ink">
          {title}
        </h2>
        <p className="max-w-[36rem] text-body text-muted">{deck}</p>
      </div>
      <ol className="mt-7 border-t border-ink">
        {rows.map((row) => (
          <li
            key={row.key}
            className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-y-2 border-b border-line py-5 [grid-template-areas:'what_n'_'ex_ex'_'all_all'] sm:grid-cols-12 sm:gap-x-(--col-gap) sm:[grid-template-areas:none]"
          >
            <div className="[grid-area:what] sm:col-span-5 sm:[grid-area:auto] lg:col-span-4">
              <div className="flex items-center gap-3">
                <ShapeGlyph shape={row.key} className="size-7 shrink-0 text-ink" />
                <h3 className="font-heading text-h4 text-ink">{row.label}</h3>
              </div>
              <p className="mt-1 max-w-[22rem] text-small text-muted sm:pl-10">{row.desc}</p>
            </div>
            <p className="text-right font-heading text-[1.875rem] leading-none tracking-[-0.02em] text-ink tabular-nums [grid-area:n] sm:col-span-1 sm:text-[2.25rem] sm:[grid-area:auto]">
              {row.count}
            </p>
            <p className="font-heading text-[1.0625rem] leading-[1.5] text-ink [grid-area:ex] sm:col-span-6 sm:text-[1.1875rem] sm:[grid-area:auto] lg:col-span-6">
              {row.examples.map((ex, i) => (
                <Fragment key={ex.slug}>
                  {i > 0 && ', '}
                  <HoverPrefetchLink
                    href={`/work/${ex.slug}`}
                    className="underline decoration-line-strong decoration-1 underline-offset-[0.2em] hover:decoration-ink"
                  >
                    {ex.title}
                  </HoverPrefetchLink>
                </Fragment>
              ))}
              {row.also && <span className="mt-1 block font-sans text-label text-subtle">{row.also}</span>}
            </p>
            <p className="text-small font-medium [grid-area:all] sm:col-span-6 sm:col-start-7 sm:[grid-area:auto] lg:col-span-1 lg:col-start-12 lg:text-right">
              {row.all && (
                <HoverPrefetchLink
                  href={row.all.href}
                  className="inline-flex min-h-touch min-w-touch items-center text-ink lg:justify-end underline decoration-1 underline-offset-[0.22em]"
                >
                  <span className="sr-only">{row.label}: </span>
                  {row.all.label}
                </HoverPrefetchLink>
              )}
            </p>
          </li>
        ))}
      </ol>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-4 text-small text-subtle">
        <span>{foot.text}</span>
        <TextLink href={foot.href} className="inline-flex min-h-touch items-center">{foot.label}</TextLink>
      </div>
    </section>
  );
}
