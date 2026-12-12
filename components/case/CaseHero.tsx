import { ViewTransition } from 'react';
import Image from 'next/image';
import type { ResolvedScreen } from '@/lib/manifest';
import { PlateFrame } from '@/components/ui/PlateFrame';

/**
 * The case-study hero plate: full container width at the file's own ratio
 * (nothing cropped), folio marks that register once per tab, shot-<slug> for
 * the morph, and a link to the file that the page's Lightbox opens at 0.
 * `shot.caption` is empty when the manifest still holds the file-name seed.
 */
export default function CaseHero({
  slug,
  shot,
  host,
  enlargeLabel,
}: {
  slug: string;
  shot: ResolvedScreen;
  host: string | null;
  enlargeLabel: string;
}) {
  const hasCaption = Boolean(shot.caption || shot.translation || host);
  return (
    <figure className="cs-hero" data-device={shot.device}>
      {/* hero: native ratio, folio marks always (hidden below 640 px), register once per tab */}
      <PlateFrame variant="hero" register className="cs-hero-plate">
        <ViewTransition name={`shot-${slug}`} share="morph" default="none">
          <a href={shot.src} data-lightbox={0} aria-label={enlargeLabel} className="block">
            <Image
              src={shot.src}
              width={shot.W}
              height={shot.H}
              alt=""
              loading="eager"
              fetchPriority="high"
              sizes="(min-width: 1296px) 1200px, 100vw"
              className="cs-hero-img"
            />
          </a>
        </ViewTransition>
      </PlateFrame>
      {hasCaption && (
        <figcaption className="mt-[1.125rem] flex flex-wrap items-baseline gap-x-4 gap-y-1 text-small text-muted">
          {(shot.caption || shot.translation) && (
            <span>
              {shot.caption && <strong className="font-semibold text-ink">{shot.caption}</strong>}
              {shot.translation && <span className="cs-tr">“{shot.translation}”</span>}
            </span>
          )}
          {host && <span className="ms-auto">{host}</span>}
        </figcaption>
      )}
    </figure>
  );
}
