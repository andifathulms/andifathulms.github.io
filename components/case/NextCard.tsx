import { ViewTransition } from 'react';
import Image from 'next/image';
import { getTranslations } from 'next-intl/server';
import type { Project, Track } from '@/lib/manifest';
import { statusOf } from '@/lib/project';
import { toCardDTO } from '@/lib/content';
import HoverPrefetchLink from '@/components/HoverPrefetchLink';
import PrivateCover from '@/components/PrivateCover';
import PrintButton from '@/components/PrintButton';
import StatusMark from '@/components/StatusMark';
import { Arrow } from '@/components/ui/Arrow';
import { PlateFrame } from '@/components/ui/PlateFrame';
import { Sheet } from '@/components/ui/Sheet';

/**
 * The end of a case study: the next system in the same track as a card whose
 * plate carries shot-<next> (it morphs into the next hero; the link is typed
 * nav-forward), then "← Previous", "All n …" (nav-back) and Print. At the end
 * of a track, next wraps to the first item.
 */
export default async function NextCard({
  next,
  prev,
  nextPosition,
  total,
  track,
  locale,
}: {
  next: Project;
  prev: Project | null;
  /** 1-based position of `next` in its track. */
  nextPosition: number;
  total: number;
  track: Track;
  locale: string;
}) {
  const t = await getTranslations({ locale, namespace: 'case_study' });
  const ta = await getTranslations({ locale, namespace: 'a11y' });
  const isGov = track === 'government';
  const status = statusOf(next, locale);
  const thumb = next.thumb ?? next.hero;
  const quietLink =
    'inline-flex min-h-touch items-center gap-1.5 text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink';

  return (
    <nav aria-label={t('more_in_track')} className="cs-next pt-(--section)">
      <Sheet
        interactive
        className="group relative grid grid-cols-12 items-center gap-x-(--col-gap) p-[clamp(1.25rem,0.6rem+2.6vw,2.5rem)] has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-[3px] has-[a:focus-visible]:outline-ink"
      >
        <div className="col-span-12 md:col-span-5">
          {/* card: 16:9 frame, folio marks on hover of the Sheet (.group) */}
          <PlateFrame variant="card">
            <ViewTransition name={`shot-${next.slug}`} share="morph" default="none">
              <div className="absolute inset-0">
                {thumb ? (
                  <Image
                    src={thumb}
                    alt=""
                    fill
                    sizes="(min-width: 768px) 30rem, 100vw"
                    className="object-cover object-left-top"
                  />
                ) : (
                  <PrivateCover project={toCardDTO(next, locale)} size="md" fill instance="next" />
                )}
              </div>
            </ViewTransition>
          </PlateFrame>
        </div>
        <div className="col-span-12 mt-5 md:col-span-6 md:col-start-7 md:mt-0">
          <p className="text-label font-medium text-subtle">
            {t(isGov ? 'next_in_gov' : 'next_in_lab', { i: nextPosition, n: total })}
          </p>
          <h3 className="mt-2 font-heading text-h3 font-normal text-ink">
            <HoverPrefetchLink
              href={`/work/${next.slug}`}
              transitionTypes={['nav-forward']}
              className="inline-flex min-h-touch items-center gap-2 no-underline decoration-1 underline-offset-[0.18em] after:absolute after:inset-0 group-hover:underline focus-visible:outline-none"
            >
              {next.title}
              <Arrow direction="forward" />
            </HoverPrefetchLink>
          </h3>
          <p className="mt-3 max-w-[34rem] text-body text-prose">{next.tagline}</p>
          <p className="mt-4">
            <StatusMark status={status.key} label={status.label} />
          </p>
        </div>
      </Sheet>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-small">
        {prev && prev.slug !== next.slug ? (
          <HoverPrefetchLink href={`/work/${prev.slug}`} transitionTypes={['nav-back']} className={`group ${quietLink}`}>
            <Arrow direction="back" />
            {t('previous', { title: prev.title })}
          </HoverPrefetchLink>
        ) : (
          <span />
        )}
        <span className="flex flex-wrap items-center gap-x-6">
          <HoverPrefetchLink href={isGov ? '/work' : '/lab'} transitionTypes={['nav-back']} className={quietLink}>
            {t(isGov ? 'all_gov' : 'all_lab', { n: total })}
          </HoverPrefetchLink>
          <PrintButton label={ta('print')} variant="quiet" />
        </span>
      </div>
    </nav>
  );
}
