import Image from 'next/image';
import type { CSSProperties } from 'react';
import type { ExhibitImage, PixelCrop } from '@/lib/register';

/**
 * Place a full screen (width × height px) inside a 16:9 frame so that only
 * the pixel crop shows (DESIGN-SPEC §2.8): no pre-cut files, no sharp at
 * build. The frame is PlateFrame's `relative overflow-hidden aspect-video`.
 * Percentages: width and left are relative to the frame width (= crop.w px),
 * top to the frame height (= crop.w × 9/16 px).
 */
function cropStyle(crop: PixelCrop, width: number): CSSProperties {
  const cropH = (crop.w * 9) / 16;
  return {
    position: 'absolute',
    maxWidth: 'none',
    height: 'auto',
    width: `${(width / crop.w) * 100}%`,
    left: `${(-crop.x / crop.w) * 100}%`,
    top: `${(-crop.y / cropH) * 100}%`,
  };
}

export default function ExhibitPicture({
  image,
  alt,
  priority = false,
}: {
  image: ExhibitImage;
  /** "" inside an aria-hidden pane. */
  alt: string;
  /** The default layer: fetchPriority high. Every layer stays loading="lazy" so a display:none pane loads nothing on phones. */
  priority?: boolean;
}) {
  if (image.crop) {
    return (
      <Image
        src={image.src}
        alt={alt}
        width={image.width}
        height={image.height}
        loading="lazy"
        fetchPriority={priority ? 'high' : 'auto'}
        style={cropStyle(image.crop, image.width)}
      />
    );
  }
  return (
    <Image
      src={image.src}
      alt={alt}
      fill
      sizes="(min-width: 1024px) 40vw, 100vw"
      loading="lazy"
      fetchPriority={priority ? 'high' : 'auto'}
      className="object-cover"
      style={{ objectPosition: image.focus }}
    />
  );
}
