import ExhibitPicture from './ExhibitPicture';
import MorphName from './MorphName';
import PrivateCover, { type PrivateCoverProps } from './PrivateCover';
import StatusMark from './StatusMark';
import { PlateFrame } from './ui/PlateFrame';
import type { ExhibitImage } from '@/lib/register';
import type { StatusKey } from '@/lib/project';

export interface PreviewItem {
  slug: string;
  title: string;
  domain: string;
  /** headlineText(): "~2,000 OIKN employees served" */
  headline: string;
  status: { key: StatusKey; label: string };
  host: string | null;
  image: ExhibitImage | null;
  /** toCardDTO(p, locale), for PrivateCover when image is null. */
  cover: PrivateCoverProps['project'];
}

export const WIDE = '(min-width: 1024px)';

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/**
 * The sticky preview plate beside the register (DESIGN-SPEC §5.5). One layer
 * per system stacked in one grid cell; only the default layer is visible.
 * lib/use-swap.ts (through SwapScope) swaps them. aria-hidden: every fact here
 * is also in the row.
 */
export default function PreviewPane({
  items,
  defaultSlug,
  onScreen,
}: {
  items: PreviewItem[];
  defaultSlug: string;
  onScreen: string;
}) {
  return (
    <aside
      aria-hidden="true"
      className="sticky top-[calc(var(--header-h)+1.75rem)] col-span-5 col-start-8 hidden px-3.5 pt-3.5 lg:block"
    >
      <div className="grid">
        {items.map((item) => {
          const isDefault = item.slug === defaultSlug;
          return (
            <div
              key={item.slug}
              data-layer={item.slug}
              hidden={!isDefault}
              className="preview__layer bg-paper [grid-area:1/1]"
            >
              <MorphName name={`shot-${item.slug}`} media={WIDE}>
                <PlateFrame variant="exhibit" register={isDefault}>
                  {item.image ? (
                    <ExhibitPicture image={item.image} alt="" priority={isDefault} />
                  ) : (
                    <PrivateCover project={item.cover} size="md" fill instance="pane" />
                  )}
                </PlateFrame>
              </MorphName>
              <div className="mt-5.5 border-t border-line pt-3.5">
                <p className="text-label font-semibold text-ink">{onScreen}</p>
                <p className="mt-1 text-small text-prose">
                  <b className="font-semibold text-ink">{item.title}</b>, {lowerFirst(item.domain)}. {item.headline}.
                </p>
                <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
                  <StatusMark status={item.status.key} label={item.status.label} />
                  {item.host && <span className="text-label text-subtle">{item.host}</span>}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
}
