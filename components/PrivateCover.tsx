import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { FOLIO_PATH, FOLIO_TILE, folioOffset } from '@/lib/folio';
import type { CardDTO } from '@/lib/project';

export interface PrivateCoverProps {
  project: Pick<CardDTO, 'slug' | 'title' | 'track' | 'icon' | 'domain' | 'coverFact'>;
  /** lg: case-study hero · md: cards, rows, dossier, preview pane · mono: thumbnail-size monogram. */
  size?: 'lg' | 'md' | 'mono';
  /** Fill the parent frame (absolute inset-0) instead of drawing its own 16:9 box. */
  fill?: boolean;
  /** Only where the cover is not inside another link. */
  walkthrough?: { href: string; label: string };
  /** Keeps SVG pattern ids unique when one page shows the same project twice. */
  instance?: string;
}

const TILE = 96;

function Lock() {
  return (
    <svg viewBox="0 0 14 14" fill="none" aria-hidden="true" className="h-3 w-3 shrink-0">
      <rect x="2.5" y="6" width="9" height="6" stroke="currentColor" strokeWidth="1.3" />
      <path d="M4.5 6V4.5a2.5 2.5 0 015 0V6" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  );
}

/**
 * The generated cover for a project with no screens to show (DESIGN-SPEC §5.4).
 * Facts come from the manifest; no fake UI, no blurred screenshot, no
 * "CONFIDENTIAL". Folio marks sit only in the text-free top-right field
 * (40% × 60%), offset by a hash of the slug so no two covers line up.
 * Works in server and client trees (needs the "cover" namespace client-side).
 */
export default function PrivateCover({ project, size = 'md', fill = false, walkthrough, instance = 'a' }: PrivateCoverProps) {
  const t = useTranslations('cover');
  const monogram = Array.from(project.title.trim())[0]?.toUpperCase() ?? '·';
  const frame = fill ? 'absolute inset-0' : size === 'mono' ? 'relative aspect-square w-full' : 'relative aspect-video w-full';

  if (size === 'mono') {
    return (
      <span aria-hidden="true" className={`${frame} flex items-center justify-center bg-band font-heading text-[1.5rem] leading-none text-band-text`}>
        {monogram}
      </span>
    );
  }

  const { x, y } = folioOffset(project.slug, TILE);
  const patternId = `folio-${project.slug}-${instance}`;
  const scale = TILE / FOLIO_TILE;
  const fact = project.coverFact;
  const label = t('label');
  const note = t('note');
  const ariaLabel = [project.title, label, fact ? `${fact.value} ${fact.label}` : null, note].filter(Boolean).join('. ');

  return (
    <div
      role={walkthrough ? undefined : 'img'}
      aria-label={walkthrough ? undefined : `${ariaLabel}.`}
      className={`@container isolate overflow-hidden bg-band text-band-text ${frame}`}
    >
      <svg aria-hidden="true" focusable="false" className="pointer-events-none absolute right-0 top-0 -z-10 h-[60%] w-[40%] text-band-text opacity-[0.14]">
        <defs>
          <pattern id={patternId} x={x} y={y} width={TILE} height={TILE} patternUnits="userSpaceOnUse">
            <path d={FOLIO_PATH} transform={`scale(${scale})`} fill="none" stroke="currentColor" strokeWidth={1.25 / scale} strokeLinecap="square" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${patternId})`} />
      </svg>

      <div className="absolute inset-0 grid grid-rows-[auto_1fr_auto] p-[clamp(1rem,0.5rem+1.6vw,1.75rem)]">
        <div aria-hidden="true" className="flex items-center gap-2 text-label text-band-muted @max-[16rem]:hidden">
          <span className={`h-2 w-2 shrink-0 ${project.track === 'government' ? 'bg-gov' : 'bg-lab'}`} />
          <Lock />
          {label}
        </div>

        <div aria-hidden="true" className="flex max-w-[60%] items-end gap-3 self-end @max-[16rem]:max-w-none">
          {project.icon ? (
            <Image src={project.icon} alt="" width={40} height={40} className="h-10 w-10 shrink-0 border border-control-band object-cover @max-[22rem]:hidden" />
          ) : (
            <span className="flex h-10 w-10 shrink-0 items-center justify-center border border-control-band font-heading text-[1.25rem] leading-none @max-[22rem]:hidden">
              {monogram}
            </span>
          )}
          <div className="min-w-0">
            <p className="font-heading text-[clamp(1.75rem,8cqi,3.5rem)] font-normal leading-none @[36rem]:font-light">{project.title}</p>
            {project.domain && <p className="mt-2 text-small text-band-muted @max-[22rem]:hidden">{project.domain}</p>}
          </div>
        </div>

        <div className="mt-4 border-t border-line-band pt-3.5 @max-[22rem]:hidden">
          {fact && (
            <p aria-hidden="true" className="flex items-baseline gap-3">
              <span className="font-heading text-[clamp(1.5rem,6cqi,2.5rem)] leading-none tabular-nums">{fact.value}</span>
              <span className="text-label text-band-muted">{fact.label}</span>
            </p>
          )}
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
            <p aria-hidden="true" className="flex items-center gap-2 whitespace-nowrap text-label text-band-subtle">
              <Lock />
              {note}
            </p>
            {walkthrough && (
              <a
                href={walkthrough.href}
                className="inline-flex min-h-touch items-center border border-control-band px-4 text-small text-band-text transition-colors hover:border-band-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-band-text"
              >
                {walkthrough.label}
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
