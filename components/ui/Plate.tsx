import Image from 'next/image';
import { ViewTransition, type CSSProperties, type ReactNode } from 'react';
import Reveal from '@/components/Reveal';
import { cx } from '@/lib/cx';
import { FolioMarks } from './FolioMarks';

export interface PlateCrop {
  /** Crop box in the file's own pixels. h defaults to w × 9/16 (a 16:9 crop). */
  x: number;
  y: number;
  w: number;
  h?: number;
}

/**
 * Every screenshot frame (DESIGN-SPEC §2.8). Square corners, a 1px line
 * outline, the image never filtered, tinted or zoomed: the proof is never
 * altered. A crop is CSS over the original file, never a pre-cut image.
 *
 *   exhibit  <Plate ratio="video" crop={screen.preview} marks="always" morphName={`shot-${slug}`} />
 *   hero     <Plate ratio="native" marks="always" register hideMarksBelowSm priority morphName=… />
 *   card     <Plate ratio="video" src={thumb} focus="top left" marks="hover" />  (parent has .group)
 *   detail   <Plate crop={{ x, y, w, h }} />
 *   thumb    <Plate ratio="video" src={thumbSm} focus="top left" />
 *
 * Rules: `priority` for the one LCP image (it is never developed); `developId`
 * only for plates below the fold; `morphName` only where the view-transition
 * naming rules in docs/redesign/03-chrome.md (Task 8) allow it, one per page.
 * The parent of a plate with marks must not clip (overflow visible).
 */
export function Plate({
  src,
  alt,
  width,
  height,
  ratio = 'video',
  crop,
  focus = 'top',
  marks = 'none',
  register = false,
  hideMarksBelowSm = false,
  developId,
  priority = false,
  morphName,
  caption,
  className,
}: {
  src: string;
  alt: string;
  /** The file's intrinsic size. */
  width: number;
  height: number;
  /** 'video' = 16:9 frame; 'native' = the file's own ratio. Ignored when `crop` is set. */
  ratio?: 'video' | 'native';
  crop?: PlateCrop;
  /** object-position inside a 16:9 frame without a crop. */
  focus?: string;
  marks?: 'always' | 'hover' | 'none';
  register?: boolean;
  hideMarksBelowSm?: boolean;
  developId?: string;
  priority?: boolean;
  morphName?: string;
  caption?: ReactNode;
  className?: string;
}) {
  const cropH = crop ? (crop.h ?? (crop.w * 9) / 16) : 0;
  const aspectRatio = crop ? `${crop.w} / ${cropH}` : ratio === 'native' ? `${width} / ${height}` : '16 / 9';

  let imgClass = '';
  let imgStyle: CSSProperties | undefined;
  if (crop) {
    // width = W/w, left = -x/w, top = -y/h (percent of the frame).
    imgStyle = {
      position: 'absolute',
      maxWidth: 'none',
      height: 'auto',
      width: `${(width / crop.w) * 100}%`,
      left: `${(-crop.x / crop.w) * 100}%`,
      top: `${(-crop.y / cropH) * 100}%`,
    };
  } else if (ratio === 'native') {
    imgClass = 'block h-auto w-full';
  } else {
    imgClass = 'absolute inset-0 h-full w-full object-cover';
    imgStyle = { objectPosition: focus };
  }

  const image = (
    <Image
      src={src}
      alt={alt}
      width={width}
      height={height}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
      className={imgClass}
      style={imgStyle}
    />
  );

  const frameClass = 'relative overflow-hidden bg-sheet outline outline-line';
  const frameStyle: CSSProperties = { aspectRatio };
  // The LCP image is never developed: it must be opaque in the first frame.
  const frame =
    developId && !priority ? (
      <Reveal id={developId} className={frameClass} style={frameStyle}>
        {image}
      </Reveal>
    ) : (
      <div className={frameClass} style={frameStyle}>
        {image}
      </div>
    );

  return (
    <figure className={cx('relative', className)}>
      <div className="relative">
        {morphName ? (
          <ViewTransition name={morphName} share="morph" default="none">
            {frame}
          </ViewTransition>
        ) : (
          frame
        )}
        {marks !== 'none' && (
          <FolioMarks mode={marks} register={register} hideBelowSm={marks === 'always' && hideMarksBelowSm} />
        )}
      </div>
      {caption && (
        <figcaption className="mt-4.5 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-small text-muted">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}
