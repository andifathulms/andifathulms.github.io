'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';

export interface LightboxShot {
  src: string;
  width: number;
  height: number;
  alt: string;
  /** Empty when the manifest has only the file-name seed. */
  caption: string;
}

export interface LightboxLabels {
  dialog: string;
  close: string;
  prev: string;
  next: string;
  /** Raw "{current} of {total}"; filled in here. */
  counter: string;
  hintKeys: string;
  hintTouch: string;
}

/**
 * One lightbox per page. Any element with data-lightbox="<index>" opens it
 * (event delegation), so openers stay server-rendered links to the image
 * file that work without JavaScript. Native <dialog>.showModal() keeps the
 * focus trap, Esc, the inert page and focus return. On pointer screens one
 * image at its own pixel size (capped); on touch screens every screen in a
 * swipeable scroll-snap track, pinch zoom left on.
 */
export default function Lightbox({ shots, labels }: { shots: LightboxShot[]; labels: LightboxLabels }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const trackRef = useRef<HTMLUListElement>(null);
  const [index, setIndex] = useState<number | null>(null);
  const total = shots.length;

  const close = useCallback(() => setIndex(null), []);
  const go = useCallback(
    (step: number) => setIndex((i) => (i === null ? null : (i + step + total) % total)),
    [total]
  );

  // Delegated opener: [data-lightbox="<index>"] anywhere on the page.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const opener = (e.target as Element | null)?.closest<HTMLElement>('[data-lightbox]');
      if (!opener) return;
      const i = Number(opener.dataset.lightbox);
      if (!Number.isInteger(i) || !shots[i]) return;
      e.preventDefault();
      setIndex(i);
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, [shots]);

  // Open and close the native dialog.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (index === null) {
      if (dialog.open) dialog.close();
      return;
    }
    if (!dialog.open) dialog.showModal();
    const item = trackRef.current?.children[index] as HTMLElement | undefined;
    item?.scrollIntoView({ block: 'nearest', inline: 'start', behavior: 'instant' });
  }, [index]);

  // Arrow keys move between screens.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || index === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') go(-1);
      if (e.key === 'ArrowRight') go(1);
    };
    dialog.addEventListener('keydown', onKey);
    return () => dialog.removeEventListener('keydown', onKey);
  }, [index, go]);

  // Touch track: keep the counter in step with swiping.
  const isOpen = index !== null;
  useEffect(() => {
    const track = trackRef.current;
    if (!track || !isOpen) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setIndex(Number((entry.target as HTMLElement).dataset.i));
        }
      },
      { root: track, threshold: 0.6 }
    );
    for (const child of Array.from(track.children)) io.observe(child);
    return () => io.disconnect();
  }, [isOpen]);

  const shot = index === null ? null : shots[index];
  const counter =
    index === null ? '' : labels.counter.replace('{current}', String(index + 1)).replace('{total}', String(total));

  return (
    <dialog
      ref={dialogRef}
      aria-label={labels.dialog}
      onClose={close}
      className="cs-lightbox m-0 h-dvh max-h-none w-screen max-w-none bg-paper p-0 text-ink"
    >
      {shot && (
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between gap-4 px-(--gutter) py-2">
            <span className="text-label text-muted tabular-nums">{counter}</span>
            <button
              type="button"
              onClick={close}
              autoFocus
              className="inline-flex min-h-touch items-center rounded-control border border-ink px-4 text-ui font-medium focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-ink"
            >
              {labels.close}
            </button>
          </div>

          <div className="hidden min-h-0 flex-1 items-center justify-center px-(--gutter) pointer-fine:flex">
            <Image
              key={shot.src}
              src={shot.src}
              width={shot.width}
              height={shot.height}
              alt={shot.alt}
              className="block h-auto max-h-[calc(100dvh-9.5rem)] w-auto max-w-[min(96vw,1600px)] object-contain outline outline-1 outline-line"
            />
          </div>

          <ul
            ref={trackRef}
            className="flex min-h-0 flex-1 snap-x snap-mandatory overflow-x-auto overscroll-x-contain pointer-fine:hidden"
          >
            {shots.map((s, i) => (
              <li key={s.src} data-i={i} className="flex w-full shrink-0 snap-center items-center justify-center px-3">
                <Image
                  src={s.src}
                  width={s.width}
                  height={s.height}
                  alt={s.alt}
                  loading={Math.abs(i - (index ?? 0)) <= 1 ? 'eager' : 'lazy'}
                  className="block h-auto max-h-full w-full object-contain"
                />
              </li>
            ))}
          </ul>

          <div className="px-(--gutter) pb-3 pt-2">
            {shot.caption && <p className="text-center text-small text-prose">{shot.caption}</p>}
            <div className="mt-2 flex items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => go(-1)}
                className="inline-flex min-h-touch items-center gap-1.5 px-2 text-ui font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              >
                <span aria-hidden="true">←</span> {labels.prev}
              </button>
              <span className="hidden text-label text-subtle pointer-fine:inline">{labels.hintKeys}</span>
              <span className="text-label text-subtle pointer-fine:hidden">{labels.hintTouch}</span>
              <button
                type="button"
                onClick={() => go(1)}
                className="inline-flex min-h-touch items-center gap-1.5 px-2 text-ui font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              >
                {labels.next} <span aria-hidden="true">→</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
