import type { ReactNode } from 'react';
import { cx } from '@/lib/cx';
import { FolioMarks } from './FolioMarks';
import type { Tone } from './Button';

export type PlateVariant = 'exhibit' | 'hero' | 'card' | 'thumb' | 'detail';

/** 'video' = a 16:9 frame (the child fills it); 'native' = the child sets the height. */
const RATIO: Record<PlateVariant, 'video' | 'native'> = {
  exhibit: 'video',
  hero: 'native',
  card: 'video',
  thumb: 'video',
  detail: 'native',
};
const MARKS: Record<PlateVariant, 'always' | 'hover' | 'none'> = {
  exhibit: 'always',
  hero: 'always',
  card: 'hover',
  thumb: 'none',
  detail: 'none',
};

/**
 * The plate frame around children you render yourself: a <picture>, an
 * <Image fill>, a PrivateCover with `fill`, an image inside a lightbox link or
 * a <ViewTransition>. Same look as Plate (square, 1px line outline, white
 * ground, folio marks outside the corners); Plate is for a plain screen file.
 *
 *   exhibit  16:9, marks always         home preview pane, /work dossier
 *   hero     native, marks always (hidden below 640px)   case-study hero
 *   card     16:9, marks on hover (parent has .group)    lab cards, next card
 *   thumb    16:9, no marks              register and list thumbnails
 *   detail   native, no marks            case-study figures
 *
 * In a 16:9 frame the child must fill it (absolute / next/image `fill`,
 * object-cover); in a native frame it is `block h-auto w-full`. The outer
 * element must not be clipped by its parent, or the marks are cut off.
 */
export function PlateFrame({
  variant = 'card',
  marks,
  register = false,
  hideMarksBelowSm,
  tone = 'paper',
  className,
  frameClassName,
  children,
}: {
  variant?: PlateVariant;
  /** Overrides the variant's default marks. */
  marks?: 'always' | 'hover' | 'none';
  /** The marks settle once per tab (the page's one on-load moment). */
  register?: boolean;
  /** Hide 'always' marks below 640px. Default: true for hero, false otherwise. */
  hideMarksBelowSm?: boolean;
  tone?: Tone;
  className?: string;
  frameClassName?: string;
  children: ReactNode;
}) {
  const m = marks ?? MARKS[variant];
  return (
    <div className={cx('relative', className)}>
      <div
        className={cx(
          'relative overflow-hidden bg-sheet outline outline-line',
          RATIO[variant] === 'video' && 'aspect-video',
          frameClassName
        )}
      >
        {children}
      </div>
      {m !== 'none' && (
        <FolioMarks
          mode={m}
          register={register}
          tone={tone}
          hideBelowSm={m === 'always' && (hideMarksBelowSm ?? variant === 'hero')}
        />
      )}
    </div>
  );
}
