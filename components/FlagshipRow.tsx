import { ViewTransition } from 'react';
import Image from 'next/image';
import { Link } from '@/i18n/navigation';
import type { ProjectMeta } from '@/lib/content';
import { statusOf } from '@/lib/project';
import { useLocale } from 'next-intl';
import { toCardDTO } from '@/lib/content';
import PrivateCover from './PrivateCover';
import { LockIcon } from './ProjectCard';
import StatusPill from './StatusPill';

export interface FlagshipLabels {
  read: string;
  live: string;
  staging: string;
  private: string;
  internal: string;
}

/**
 * The government track's large format. The screenshot gets half the row and
 * the impact numbers come before the prose, because for internal systems the
 * numbers are the only proof a visitor can't click through to.
 */
export default function FlagshipRow({
  project,
  labels,
  reverse = false,
  headingLevel = 'h3',
  priority = false,
}: {
  project: ProjectMeta;
  labels: FlagshipLabels;
  reverse?: boolean;
  headingLevel?: 'h2' | 'h3';
  priority?: boolean;
}) {
  const Heading = headingLevel;
  const metrics = (project.metrics ?? []).slice(0, 3);
  const href = `/work/${project.slug}`;

  const locale = useLocale();
  const s = statusOf(project, locale);
  const status = { text: s.label, pill: s.live, lock: s.glyph === 'lock' };

  return (
    // The screenshot always gets the wider column. Reversing only the order
    // left it in the narrow one on alternate rows.
    <article
      className={`grid items-center gap-8 lg:gap-14 ${
        reverse ? 'lg:grid-cols-[1fr_1.2fr]' : 'lg:grid-cols-[1.2fr_1fr]'
      }`}
    >
      <ViewTransition name={`shot-${project.slug}`} share="morph" default="none">
        <Link
          href={href}
          tabIndex={-1}
          aria-hidden="true"
          className={`group relative block aspect-[16/10] overflow-hidden rounded-media border border-line-strong bg-deck ${
            reverse ? 'lg:order-2' : ''
          }`}
        >
          {project.hero ? (
            <Image
              src={project.hero}
              alt=""
              fill
              priority={priority}
              sizes="(max-width: 1024px) 100vw, 620px"
              className="object-cover object-top transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
            />
          ) : (
            <PrivateCover project={toCardDTO(project, locale)} size="md" fill instance="row" />
          )}
        </Link>
      </ViewTransition>

      <div>
        <p className="mb-3 font-mono text-meta text-subtle">
          {[project.timeframe, project.role].filter(Boolean).join(' · ')}
        </p>
        <Heading className="mb-3 flex items-center gap-3 font-heading text-h2 font-normal text-ink">
          {project.icon ? (
            <Image
              src={project.icon}
              alt=""
              aria-hidden="true"
              width={40}
              height={40}
              className="h-10 w-10 flex-shrink-0 rounded-lg border border-line object-cover"
            />
          ) : (
            // No product mark of its own: a monogram tile (DESIGN-SPEC §9.3).
            <span
              aria-hidden="true"
              className="grid size-10 text-[1.25rem] shrink-0 place-items-center bg-band font-heading font-normal leading-none text-band-text"
            >
              {Array.from(project.title.trim())[0]?.toUpperCase()}
            </span>
          )}
          <Link href={href} className="transition-colors hover:text-ink">
            {project.title}
          </Link>
        </Heading>
        <p className="max-w-xl text-lead text-muted">{project.tagline}</p>

        {metrics.length > 0 && (
          <dl className="my-6 grid grid-cols-2 gap-x-6 gap-y-4 border-y border-line py-5 sm:grid-cols-3">
            {metrics.map((m) => (
              // Reversed so the dt is announced first; justify-end then packs
              // the pair to the top, so values line up when labels wrap.
              <div key={m.label} className="flex flex-col-reverse justify-end">
                <dt className="text-sm leading-snug text-muted">{m.label}</dt>
                <dd className="mb-1 font-heading text-[1.75rem] leading-none text-ink [overflow-wrap:anywhere]">
                  {m.value}
                </dd>
              </div>
            ))}
          </dl>
        )}

        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <Link
            href={href}
            className="group inline-flex min-h-touch items-center gap-1.5 text-sm font-medium text-ink transition-colors hover:text-ink"
          >
            {labels.read}
            <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">
              →
            </span>
          </Link>
          {status &&
            (status.pill ? (
              <StatusPill label={status.text} />
            ) : (
              <span className="inline-flex items-center gap-1.5 text-sm text-subtle">
                {status.lock && <LockIcon />}
                {status.text}
              </span>
            ))}
        </div>
      </div>
    </article>
  );
}

/** The compact sibling, for the two rows under the lead flagship on the home page. */
export function FlagshipMini({ project }: { project: ProjectMeta }) {
  const locale = useLocale();
  return (
    <Link
      href={`/work/${project.slug}`}
      className="group flex items-center gap-4 rounded-media border border-line bg-deck p-3.5 transition-colors hover:border-line-strong"
    >
      <span className="relative block aspect-[16/10] w-28 flex-shrink-0 overflow-hidden rounded-md border border-line">
        {project.hero ? (
          <Image
            src={project.thumbSm ?? project.hero}
            alt=""
            fill
            sizes="112px"
            className="object-cover object-top"
          />
        ) : (
          <PrivateCover project={toCardDTO(project, locale)} size="mono" fill instance="mini" />
        )}
      </span>
      <span className="min-w-0">
        <span className="block font-heading text-[1.25rem] leading-tight text-ink transition-colors group-hover:text-ink">
          {project.title}
        </span>
        <span className="mt-1 line-clamp-2 block text-sm text-muted">{project.tagline}</span>
      </span>
    </Link>
  );
}
