import Image from 'next/image';
import { ViewTransition } from 'react';
import HoverPrefetchLink from './HoverPrefetchLink';
import PrivateCover from './PrivateCover';
import StatusMark from './StatusMark';
import { PlateFrame } from './ui/PlateFrame';
import type { CardDTO } from '@/lib/project';

/** View-transition classes for the lab re-layout; they apply only to transitions typed 'reflow'. */
export const REFLOW = {
  update: { reflow: 'reflow-move', default: 'none' },
  enter: { reflow: 'reflow-in', default: 'none' },
  exit: { reflow: 'reflow-out', default: 'none' },
} as const;

/**
 * A lab card (DESIGN-SPEC §5.9): a 16:9 plate, the title as a stretched
 * link, the tagline, one fact, and a status line only for exceptions. No
 * pill, year, type chip or "Live" label. Hover and focus bring in the folio
 * marks (PlateFrame `card`) and underline the title. Below 640 px it is a
 * thumb row: 120 px plate left, title and fact right, tagline hidden.
 * The outer ViewTransition re-lays the card out on `reflow` transitions; the
 * inner one carries shot-<slug> for the morph into the case study.
 */
export default function LabCard({
  project: p,
  statusLabel,
  size = 'shelf',
}: {
  project: CardDTO;
  /** Only for exceptions (not live): p.status.label (the statusNote when there is one), else null. */
  statusLabel: string | null;
  size?: 'shelf' | 'start';
}) {
  return (
    <ViewTransition {...REFLOW} default="none">
      <article className="group relative flex flex-col has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-4 has-[:focus-visible]:outline-ink max-sm:grid max-sm:grid-cols-[7.5rem_minmax(0,1fr)] max-sm:content-start max-sm:gap-x-4 max-sm:border-b max-sm:border-line max-sm:py-4">
        <ViewTransition name={`shot-${p.slug}`} share="morph" default="none">
          <PlateFrame variant="card" hideMarksBelowSm className="max-sm:row-span-4">
            {p.thumb ? (
              <Image
                src={p.thumb}
                alt=""
                fill
                sizes="(min-width: 900px) 25vw, (min-width: 640px) 50vw, 120px"
                loading="lazy"
                className="object-cover object-left-top"
              />
            ) : (
              <PrivateCover project={p} size="md" fill instance={size} />
            )}
          </PlateFrame>
        </ViewTransition>
        <h3
          className={`mt-4 font-heading tracking-[-0.005em] text-ink max-sm:mt-0 max-sm:text-[1.1875rem] ${
            size === 'start' ? 'text-h3' : 'text-h4'
          }`}
        >
          <HoverPrefetchLink
            href={`/work/${p.slug}`}
            className="no-underline decoration-1 underline-offset-[0.18em] after:absolute after:inset-0 group-hover:underline group-focus-within:underline focus-visible:outline-none"
          >
            {p.title}
          </HoverPrefetchLink>
        </h3>
        <p className="mt-1.5 text-pretty text-small text-prose max-sm:hidden">{p.tagline}</p>
        {p.coverFact && (
          <p className="mt-2 text-label text-muted max-sm:mt-1">
            <b className="font-semibold text-ink">{p.coverFact.value}</b> {p.coverFact.label}
          </p>
        )}
        {statusLabel && <StatusMark status={p.status.key} label={statusLabel} className="mt-1.5" />}
      </article>
    </ViewTransition>
  );
}
