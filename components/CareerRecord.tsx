import { TextLink } from './ui/TextLink';
import { monthIndex, type CareerRole } from '@/lib/career';

/**
 * The dated career record (DESIGN-SPEC §5.6): organisation, role + place, a
 * month-accurate track and the dates. Bars sit at true month positions and
 * never animate; overlaps show as they were.
 */
export default function CareerRecord({
  title,
  link,
  columns,
  roles,
  axis,
  education,
}: {
  title: string;
  link: { href: string; label: string };
  columns: { org: string; role: string; years: string };
  roles: CareerRole[];
  axis: { from: string; to: string };
  education: { label: string; text: string };
}) {
  const span = monthIndex(axis.to) - monthIndex(axis.from);
  const pct = (ym: string) => ((monthIndex(ym) - monthIndex(axis.from)) / span) * 100;
  const firstYear = Number(axis.from.slice(0, 4));
  const years = Array.from({ length: Number(axis.to.slice(0, 4)) - firstYear }, (_, i) => firstYear + i);
  const grid = 'sm:grid-cols-[minmax(0,2.6fr)_minmax(0,3fr)_minmax(0,5fr)_minmax(0,1.9fr)]';

  return (
    <section aria-labelledby="career-h" className="mt-(--section)">
      <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
        <h2 id="career-h" className="font-heading text-h2 text-ink">
          {title}
        </h2>
        <TextLink href={link.href} className="inline-flex min-h-touch items-center">{link.label}</TextLink>
      </div>
      <div className="mt-6 border-t border-ink">
        <div
          aria-hidden="true"
          className={`hidden min-h-10 items-center gap-x-(--col-gap) border-b border-line text-label sm:grid ${grid}`}
        >
          <span className="font-medium text-muted">{columns.org}</span>
          <span className="font-medium text-muted">{columns.role}</span>
          <span className="relative h-10 text-subtle">
            {years.map((y) => (
              <span
                key={y}
                className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 tabular-nums"
                style={{ left: `${pct(`${y}-07`)}%` }}
              >
                {y}
              </span>
            ))}
          </span>
          <span className="text-right font-medium text-muted">{columns.years}</span>
        </div>
        <ol>
          {roles.map((r) => (
            <li
              key={`${r.org}-${r.start}`}
              className={`grid grid-cols-[minmax(0,1fr)_auto] gap-y-1 border-b border-line py-4 [grid-template-areas:'org_dates'_'role_role'_'track_track'] sm:min-h-17 sm:items-center sm:gap-x-(--col-gap) sm:py-3 sm:[grid-template-areas:'org_role_track_dates'] ${grid}`}
            >
              <span className="font-heading text-[1.25rem] leading-[1.2] text-ink [grid-area:org]">{r.org}</span>
              <span className="text-small font-medium leading-[1.4] text-ink [grid-area:role]">
                {r.role}
                <span className="font-normal text-muted max-sm:before:content-[',_'] sm:block">{r.place}</span>
              </span>
              <span
                aria-hidden="true"
                className="relative h-4 [grid-area:track] before:absolute before:inset-x-0 before:top-1/2 before:h-px before:bg-line sm:h-6"
              >
                {years.slice(1).map((y) => (
                  <span key={y} className="absolute inset-y-0 w-px bg-line" style={{ left: `${pct(`${y}-01`)}%` }} />
                ))}
                <i
                  className={`absolute top-1/2 h-2 -translate-y-1/2 ${r.current ? 'bg-ink' : 'bg-line-strong'}`}
                  style={{ left: `${pct(r.start)}%`, width: `${pct(r.barTo) - pct(r.start)}%` }}
                />
              </span>
              <span className="text-right text-label leading-[1.4] text-muted tabular-nums [grid-area:dates]">{r.when}</span>
            </li>
          ))}
        </ol>
        <p className="pt-4 text-small text-muted">
          <b className="font-medium text-ink">{education.label}</b>
          {' '}
          {education.text}
        </p>
      </div>
    </section>
  );
}
