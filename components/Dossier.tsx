import ExhibitPicture from './ExhibitPicture';
import MorphName from './MorphName';
import PrivateCover, { type PrivateCoverProps } from './PrivateCover';
import StatusMark from './StatusMark';
import { Button } from './ui/Button';
import { PlateFrame } from './ui/PlateFrame';
import { WIDE } from './PreviewPane';
import type { ExhibitImage } from '@/lib/register';
import type { MetricView, StatusKey } from '@/lib/project';

export interface DossierItem {
  slug: string;
  title: string;
  domain: string;
  problem: string | null;
  timeframe: string;
  glance: { for: string; result: string };
  /** outcomeOf(p): a figure (value + label) or a sentence (text). */
  outcome: MetricView | null;
  /** statusOf(p, locale).key and .label. */
  status: { key: StatusKey; label: string };
  isPrivate: boolean;
  image: ExhibitImage | null;
  thumbSm: string | null;
  /** toCardDTO(p, locale): PrivateCover reads slug, title, track, icon, domain and coverFact. */
  cover: PrivateCoverProps['project'];
  /** mailto: with the subject "Walkthrough: <title>", private systems only. */
  walkthroughHref: string | null;
}

export interface DossierLabels {
  for: string;
  result: string;
  inNumbers: string;
  status: string;
  read: string;
  walkthrough: string;
  privateLine: string;
}

/**
 * One system's dossier beside the /work list (DESIGN-SPEC §5.8). WorkIndex
 * renders one per system; only the active one is visible, and
 * lib/use-swap.ts swaps them (the preview__layer fade, data-top on the
 * incoming one). Hidden dossiers are `hidden`, so they are out of the
 * accessibility tree and the tab order.
 */
export default function Dossier({ item, visible, labels }: { item: DossierItem; visible: boolean; labels: DossierLabels }) {
  // A figure only: Aksara's outcome is the result sentence (`text`), so it shows no "In numbers".
  const numbers = !item.isPrivate && item.outcome?.value ? item.outcome : null;
  return (
    <article
      data-layer={item.slug}
      hidden={!visible}
      aria-labelledby={`d-${item.slug}`}
      className="preview__layer absolute inset-0 overflow-y-auto bg-paper px-3.5 pb-1 pt-3.5 [scrollbar-width:thin]"
    >
      <MorphName name={`shot-${item.slug}`} media={WIDE}>
        <PlateFrame variant="exhibit">
          {item.image ? (
            <ExhibitPicture image={item.image} alt={item.image.alt} priority={visible} />
          ) : (
            <PrivateCover project={item.cover} size="md" fill instance="dossier" />
          )}
        </PlateFrame>
      </MorphName>
      <h2 id={`d-${item.slug}`} className="mt-6 font-heading text-h3 text-ink">
        {item.title}
      </h2>
      <p className="mt-1 text-small text-muted">{item.domain}</p>
      {item.problem && <p className="mt-3.5 text-pretty text-body text-prose">{item.problem}</p>}
      <dl className="mt-4 grid grid-cols-2 gap-x-(--col-gap) gap-y-3 border-t border-line pt-3.5">
        <div>
          <dt className="text-label font-medium text-subtle">{labels.for}</dt>
          <dd className="mt-1 text-small text-ink">{item.glance.for}</dd>
        </div>
        <div>
          <dt className="text-label font-medium text-subtle">{labels.result}</dt>
          <dd className="mt-1 text-small text-ink">{item.glance.result}</dd>
        </div>
        {numbers && (
          <div>
            <dt className="text-label font-medium text-subtle">{labels.inNumbers}</dt>
            <dd className="mt-1 text-small text-ink">
              <span className="mr-1.5 font-heading text-[1.375rem] leading-[1.1] tabular-nums">{numbers.value}</span>
              {numbers.label}
            </dd>
          </div>
        )}
        <div>
          <dt className="text-label font-medium text-subtle">{labels.status}</dt>
          <dd className="mt-1">
            <StatusMark status={item.status.key} label={item.status.label} />
          </dd>
        </div>
      </dl>
      {item.isPrivate && <p className="mt-3.5 text-small text-muted">{labels.privateLine}</p>}
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Button href={`/work/${item.slug}`} variant="primary">
          {labels.read}
        </Button>
        {item.walkthroughHref && (
          <Button href={item.walkthroughHref} variant="secondary">
            {labels.walkthrough}
          </Button>
        )}
      </div>
    </article>
  );
}
