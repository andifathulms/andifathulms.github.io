import Image from 'next/image';
import type { ResolvedScreen } from '@/lib/manifest';
import { detailCrop, type ScreenDetail } from '@/lib/case-study';
import { PlateFrame } from '@/components/ui/PlateFrame';

interface FigureProps {
  shot: ResolvedScreen;
  id: string;
  lightboxIndex: number;
  /** Accessible name of the enlarge link, built from the screen's alt. */
  enlargeLabel: string;
  /** The bold line of the caption; empty when the manifest has only the file-name seed. */
  lead: string;
  /** "Demo data" / "Names and IDs blurred", or null. */
  dataNote: string | null;
}

function hasText({ lead, shot, dataNote }: Pick<FigureProps, 'lead' | 'shot' | 'dataNote'>): boolean {
  return Boolean(lead || shot.translation || dataNote);
}

function AsideText({ lead, shot, dataNote }: Pick<FigureProps, 'lead' | 'shot' | 'dataNote'>) {
  return (
    <>
      {lead && <b>{lead}</b>}
      {shot.translation && <span className="cs-tr">“{shot.translation}”</span>}
      {dataNote && <span className="mt-2 block text-label text-subtle">{dataNote}</span>}
    </>
  );
}

/**
 * A CSS crop of the full screen (the same file as elsewhere, so no extra
 * download), a locator thumbnail with an ink box showing where the crop sits,
 * the caption and the italic English translation (EN pages only).
 */
export function DetailFigure({ detail, ...props }: FigureProps & { detail: ScreenDetail }) {
  const { shot, id, lightboxIndex, enlargeLabel } = props;
  const crop = detailCrop(detail, shot.W, shot.H);
  return (
    <figure className="cs-fig" aria-labelledby={hasText(props) ? `${id}-cap` : undefined}>
      <figcaption id={`${id}-cap`} className="cs-fig-aside">
        <span aria-hidden="true" className="cs-locator">
          <Image src={shot.src} width={shot.W} height={shot.H} alt="" loading="lazy" sizes="18rem" />
          <i style={crop.box} />
        </span>
        <AsideText {...props} />
      </figcaption>
      <div className="cs-fig-main">
        <a
          href={shot.src}
          data-lightbox={lightboxIndex}
          aria-label={enlargeLabel}
          className="cs-detail"
          style={{ aspectRatio: crop.aspectRatio }}
        >
          <Image
            src={shot.src}
            width={shot.W}
            height={shot.H}
            alt=""
            loading="lazy"
            sizes="(min-width: 1024px) 56rem, 100vw"
            className="cs-crop-img"
            style={crop.img}
          />
        </a>
      </div>
    </figure>
  );
}

/** The whole screen at its own ratio, caption in the aside. */
export function PlateFigure(props: FigureProps) {
  const { shot, id, lightboxIndex, enlargeLabel } = props;
  return (
    <figure className="cs-fig" aria-labelledby={hasText(props) ? `${id}-cap` : undefined}>
      {hasText(props) && (
        <figcaption id={`${id}-cap`} className="cs-fig-aside">
          <AsideText {...props} />
        </figcaption>
      )}
      <div className="cs-fig-main" data-device={shot.device}>
        <PlateFrame variant="detail">
          <a href={shot.src} data-lightbox={lightboxIndex} aria-label={enlargeLabel} className="block">
            <Image
              src={shot.src}
              width={shot.W}
              height={shot.H}
              alt=""
              loading="lazy"
              sizes="(min-width: 1024px) 56rem, 100vw"
              className="block h-auto w-full"
            />
          </a>
        </PlateFrame>
      </div>
    </figure>
  );
}
