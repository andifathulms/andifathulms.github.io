import { ViewTransition } from 'react';
import Image from 'next/image';
import HoverPrefetchLink from './HoverPrefetchLink';
import PrivateCover from './PrivateCover';
import type { CardDTO } from '@/lib/project';
import CardPreview from './CardPreview';
import StatusPill from './StatusPill';
import TrackMark from './TrackMark';

const CARD_SIZES = '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 360px';

export interface ProjectCardLabels {
  /** "Explainer", "Data atlas"… — the project's problem shape, singular. */
  type: string;
  live: string;
  private: string;
}

/**
 * One label line instead of three rows of chips: track marker + type on the
 * left, year on the right. The full tag and stack lists live on the case
 * study, where there's room for them.
 */
export default function ProjectCard({
  project,
  labels,
}: {
  project: CardDTO;
  labels: ProjectCardLabels;
}) {
  const year = project.year;
  const isPrivate = project.isPrivate;

  return (
    <HoverPrefetchLink href={`/work/${project.slug}`} className="group flex h-full flex-col">
      <ViewTransition name={`shot-${project.slug}`} share="morph" default="none">
        <div className="relative mb-4 aspect-[16/10] overflow-hidden rounded-media border border-line bg-deck transition-colors group-hover:border-line-strong">
          {project.thumb ? (
            <CardPreview hero={project.thumb} images={project.previewThumbs} alt={project.title} sizes={CARD_SIZES} />
          ) : (
            <PrivateCover project={project} size="md" fill instance="card" />
          )}
          {project.live && (
            <StatusPill label={labels.live} className="absolute right-2.5 top-2.5 z-10" />
          )}
        </div>
      </ViewTransition>

      <div className="mb-2 flex items-center gap-2 text-sm text-muted">
        <TrackMark track={project.track} />
        <span>{labels.type}</span>
        {isPrivate && (
          <span className="inline-flex items-center gap-1 text-subtle">
            <span aria-hidden="true">·</span>
            <LockIcon />
            {labels.private}
          </span>
        )}
        {year && <span className="ml-auto font-mono text-xs text-subtle">{year}</span>}
      </div>

      <h3 className="mb-2 flex items-center gap-2.5 font-heading text-h3 font-normal text-ink transition-colors group-hover:text-ink">
        {project.icon ? (
          <Image
            src={project.icon}
            alt=""
            aria-hidden="true"
            width={28}
            height={28}
            className="h-7 w-7 flex-shrink-0 rounded-md border border-line object-cover"
          />
        ) : (
          // No product mark of its own: a monogram tile (DESIGN-SPEC §9.3).
          <span
            aria-hidden="true"
            className="grid size-7 text-[0.9375rem] shrink-0 place-items-center bg-band font-heading font-normal leading-none text-band-text"
          >
            {Array.from(project.title.trim())[0]?.toUpperCase()}
          </span>
        )}
        {/* The arrow is a sibling, not inline text: inline, it could be
            balanced onto a second line of a short title, which pushed the
            icon and tagline out of line with neighbouring cards. */}
        <span className="min-w-0 [text-wrap:wrap]">{project.title}</span>
        <span
          aria-hidden="true"
          className="-translate-x-1 flex-shrink-0 text-ink opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100 motion-reduce:translate-x-0 motion-reduce:transition-none"
        >
          →
        </span>
      </h3>

      <p className="mb-4 line-clamp-2 text-[0.9375rem] leading-relaxed text-muted">
        {project.tagline}
      </p>

      <p className="mt-auto text-sm text-subtle">{project.stackTop3.join(' · ')}</p>
    </HoverPrefetchLink>
  );
}

export function LockIcon({ className = 'h-3 w-3' }: { className?: string }) {
  return (
    <svg viewBox="0 0 14 14" fill="none" aria-hidden="true" className={className}>
      <rect x="2.5" y="6" width="9" height="6" rx="1" stroke="currentColor" strokeWidth="1.2" />
      <path d="M4.5 6V4.5a2.5 2.5 0 015 0V6" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}
