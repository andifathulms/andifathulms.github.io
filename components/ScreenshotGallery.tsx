import Image from 'next/image';
import type { ResolvedScreen } from '@/lib/manifest';
import { PlateFrame } from '@/components/ui/PlateFrame';

/**
 * Screens no decision claims, after the story. Each tile is a link to the
 * file that the page's Lightbox intercepts (data-lightbox). A screen whose
 * caption is still the file-name seed shows no caption (the page passes "").
 */
export default function ScreenshotGallery({
  shots,
  title,
  indexOf,
  enlarge,
  dataNote,
}: {
  shots: ResolvedScreen[];
  title: string;
  indexOf: Map<string, number>;
  enlarge: (alt: string) => string;
  dataNote: (shot: ResolvedScreen) => string | null;
}) {
  return (
    <section aria-labelledby="more-screens" data-chapter={title} className="cs-chapter">
      <h2 id="more-screens" className="cs-chapter-h">
        {title}
      </h2>
      <ul className="cs-more grid gap-x-(--col-gap) gap-y-8 sm:grid-cols-2">
        {shots.map((s) => {
          const note = dataNote(s);
          const mobile = s.device === 'mobile';
          return (
            <li key={s.src}>
              <figure className="group">
                {/* detail: native frame (the tile's own aspect class sets the height); marks on hover of the figure (.group) */}
                <PlateFrame variant="detail" marks="hover">
                  <a href={s.src} data-lightbox={indexOf.get(s.src)} aria-label={enlarge(s.alt)} className="block">
                    <Image
                      src={s.thumb ?? s.src}
                      width={mobile ? 360 : 800}
                      height={mobile ? 780 : 450}
                      alt=""
                      loading="lazy"
                      sizes="(min-width: 1024px) 28rem, (min-width: 640px) 50vw, 100vw"
                      className={`block w-full object-cover object-top ${mobile ? 'aspect-[360/780]' : 'aspect-video'}`}
                    />
                  </a>
                </PlateFrame>
                {(s.caption || note) && (
                  <figcaption className="mt-3 text-small text-muted">
                    {s.caption}
                    {note && <span className="block text-label text-subtle">{note}</span>}
                  </figcaption>
                )}
              </figure>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
