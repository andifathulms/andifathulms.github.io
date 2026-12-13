import Image from 'next/image';
import HoverPrefetchLink from './HoverPrefetchLink';
import MorphName from './MorphName';
import PrivateCover, { type PrivateCoverProps } from './PrivateCover';
import StatusMark from './StatusMark';
import { PlateFrame } from './ui/PlateFrame';
import { TextLink } from './ui/TextLink';
import type { MetricView, StatusKey } from '@/lib/project';

export interface RegisterRow {
  slug: string;
  title: string;
  domain: string;
  /** metricOf(p, p.headline): { value, label } or { text } (Aksara's result sentence). */
  headline: MetricView | null;
  /** From statusOf(p, locale): the key for the glyph, the label already localised. */
  status: { key: StatusKey; label: string };
  timeframe: string;
  thumbSm: string | null;
  /** toCardDTO(p, locale): what PrivateCover draws when there is no screen. */
  cover: PrivateCoverProps['project'];
}

/** Below 1024 px a row is a link with a thumbnail; from 1024 px a three-column ruled row. */
export const NARROW = '(max-width: 1023.98px)';

/**
 * The government register (DESIGN-SPEC §5.5): ten ruled rows in showcase.work
 * order. The title link's ::after covers the row, so the whole row is the
 * link; the row's inset outline is its focus ring.
 */
export default function GovRegister({
  rows,
  activeSlug,
  columns,
  listLabel,
  foot,
}: {
  rows: RegisterRow[];
  activeSlug: string;
  columns: { system: string; number: string; status: string };
  listLabel: string;
  foot: { href: string; label: string; note: string };
}) {
  return (
    <div className="col-span-12 border-t border-ink lg:col-span-7">
      <div
        aria-hidden="true"
        className="hidden grid-cols-[minmax(0,1fr)_minmax(0,1.55fr)_minmax(0,1fr)] gap-x-4 border-b border-line px-3 py-2.5 text-label font-medium text-subtle lg:grid"
      >
        <span>{columns.system}</span>
        <span>{columns.number}</span>
        <span>{columns.status}</span>
      </div>
      <ol aria-label={listLabel}>
        {rows.map((row) => (
          <li
            key={row.slug}
            data-preview={row.slug}
            data-active={row.slug === activeSlug ? '' : undefined}
            className="row-tick group relative grid grid-cols-[6rem_minmax(0,1fr)] items-start gap-x-3.5 gap-y-1 border-b border-line py-4 [grid-template-areas:'thumb_sys'_'thumb_num'_'thumb_stat'] hover:bg-sunk focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-ink lg:min-h-19 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.55fr)_minmax(0,1fr)] lg:items-baseline lg:gap-x-4 lg:px-3 lg:py-3.5 lg:[grid-template-areas:'sys_num_stat'] lg:focus-within:bg-sunk lg:data-[active]:bg-sunk"
          >
            <div aria-hidden="true" className="[grid-area:thumb] lg:hidden">
              <MorphName name={`shot-${row.slug}`} media={NARROW}>
                <PlateFrame variant="thumb">
                  {row.thumbSm ? (
                    <Image src={row.thumbSm} alt="" fill sizes="96px" loading="lazy" className="object-cover object-left-top" />
                  ) : (
                    <PrivateCover project={row.cover} size="mono" fill instance="row" />
                  )}
                </PlateFrame>
              </MorphName>
            </div>

            <div className="[grid-area:sys]">
              <HoverPrefetchLink
                href={`/work/${row.slug}`}
                className="font-heading text-h4 text-ink no-underline decoration-1 underline-offset-[0.18em] after:absolute after:inset-0 group-hover:underline focus-visible:outline-none"
              >
                {row.title}
              </HoverPrefetchLink>
              <small className="mt-0.5 block text-label text-muted">{row.domain}</small>
            </div>

            {row.headline?.text ? (
              <p className="text-small text-prose [grid-area:num]">{row.headline.text}</p>
            ) : row.headline?.value ? (
              <p className="grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-3 [grid-area:num] lg:grid-cols-[6.5rem_minmax(0,1fr)] lg:max-[75rem]:grid-cols-1 lg:max-[75rem]:gap-y-0.5">
                {/* justify-self-end: a value wider than the column (Jejak's "50–5,000 m") grows to the left into the gap after the name, instead of into its label. */}
                <span className="whitespace-nowrap font-heading text-[1.125rem] leading-[1.2] tracking-[-0.01em] text-ink lg:justify-self-end lg:text-right lg:text-[1.375rem] lg:max-[75rem]:justify-self-start lg:max-[75rem]:text-left">
                  {row.headline.value}
                </span>
                <span className="text-small text-muted">{row.headline.label}</span>
              </p>
            ) : (
              <span className="[grid-area:num]" />
            )}

            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 [grid-area:stat] lg:flex-col lg:gap-1">
              <StatusMark status={row.status.key} label={row.status.label} />
              <span className="text-label text-subtle">{row.timeframe}</span>
            </div>
          </li>
        ))}
      </ol>
      <div className="flex min-h-13 flex-wrap items-center justify-between gap-x-4 text-small text-subtle">
        <TextLink href={foot.href} className="inline-flex min-h-touch items-center">{foot.label}</TextLink>
        <span>{foot.note}</span>
      </div>
    </div>
  );
}
