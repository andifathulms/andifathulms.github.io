import Image from 'next/image';
import Dossier, { type DossierItem, type DossierLabels } from './Dossier';
import HoverPrefetchLink from './HoverPrefetchLink';
import MorphName from './MorphName';
import PrivateCover from './PrivateCover';
import StatusMark from './StatusMark';
import SwapScope from './SwapScope';
import { PlateFrame } from './ui/PlateFrame';
import { NARROW } from './GovRegister';

/**
 * The /work register (DESIGN-SPEC §5.8): the ruled list in columns 1–6 and
 * the dossier column in 7–12. The dossier column has `contain: size`, so the
 * grid row takes its height from the list alone, and each dossier inside it
 * is absolute inset-0: exactly as tall as the list, scrolling inside its own
 * box when it is longer. Below 1024 px the column is display:none and the
 * rows are links with 96 px thumbnails. The swap is SwapScope (lib/use-swap.ts).
 */
export default function WorkIndex({
  items,
  listLabel,
  hint,
  labels,
}: {
  items: DossierItem[];
  listLabel: string;
  hint: string;
  labels: DossierLabels;
}) {
  const activeSlug = items[0]?.slug ?? '';
  return (
    <SwapScope className="mt-5 grid grid-cols-12 gap-x-(--col-gap)">
      <div className="col-span-12 self-start lg:col-span-6 lg:min-h-[32rem]">
        <ol aria-label={listLabel} className="border-t border-ink">
          {items.map((item) => (
            <li
              key={item.slug}
              data-preview={item.slug}
              data-active={item.slug === activeSlug ? '' : undefined}
              className="row-tick group relative grid grid-cols-[6rem_minmax(0,1fr)] items-start gap-x-3.5 gap-y-1 border-b border-line py-4 [grid-template-areas:'thumb_sys'_'thumb_stat'] hover:bg-sunk focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-ink lg:min-h-16 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-x-4 lg:px-3 lg:py-2.5 lg:[grid-template-areas:'sys_stat'] lg:focus-within:bg-sunk lg:data-[active]:bg-sunk"
            >
              <div aria-hidden="true" className="[grid-area:thumb] lg:hidden">
                <MorphName name={`shot-${item.slug}`} media={NARROW}>
                  <PlateFrame variant="thumb">
                    {item.thumbSm ? (
                      <Image src={item.thumbSm} alt="" fill sizes="96px" loading="lazy" className="object-cover object-left-top" />
                    ) : (
                      <PrivateCover project={item.cover} size="mono" fill instance="row" />
                    )}
                  </PlateFrame>
                </MorphName>
              </div>
              <div className="[grid-area:sys]">
                <HoverPrefetchLink
                  href={`/work/${item.slug}`}
                  className="font-heading text-h4 text-ink no-underline decoration-1 underline-offset-[0.18em] after:absolute after:inset-0 group-hover:underline focus-visible:outline-none"
                >
                  {item.title}
                </HoverPrefetchLink>
                <small className="mt-0.5 block text-label text-muted">{item.domain}</small>
              </div>
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 [grid-area:stat] lg:flex-col lg:items-end lg:gap-0.5">
                <StatusMark status={item.status.key} label={item.status.label} />
                <span className="text-label text-subtle">{item.timeframe}</span>
              </div>
            </li>
          ))}
        </ol>
        <p className="hidden px-3 pt-3 text-label text-subtle lg:block">{hint}</p>
      </div>
      <div className="relative col-span-6 col-start-7 hidden [contain:size] lg:block">
        {items.map((item) => (
          <Dossier key={item.slug} item={item} visible={item.slug === activeSlug} labels={labels} />
        ))}
      </div>
    </SwapScope>
  );
}
