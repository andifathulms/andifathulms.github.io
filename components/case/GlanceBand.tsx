import { getTranslations } from 'next-intl/server';
import type { Project } from '@/lib/manifest';
import HoverPrefetchLink from '@/components/HoverPrefetchLink';

/**
 * "At a glance" (DESIGN-SPEC §5.12): the result sentence, the metrics as a
 * two-column ruled ledger, skills, and the stack as links into the lab search.
 */
export default async function GlanceBand({ project, locale }: { project: Project; locale: string }) {
  const t = await getTranslations({ locale, namespace: 'case_study' });
  // outcomeIsReal (CONTRACTS §3.1): the `outcome` metric is a real outcome, so the
  // band says "Outcome" and that metric leads. Otherwise "In numbers", metrics in
  // manifest order. `outcome` may be "result" (a sentence): then nothing is reordered.
  const real = project.outcomeIsReal === true;
  const first = real && typeof project.outcome === 'number' && project.metrics[project.outcome] ? project.outcome : null;
  const metrics =
    first === null ? project.metrics : [project.metrics[first], ...project.metrics.filter((_, i) => i !== first)];

  return (
    <section aria-labelledby="at-a-glance" className="cs-glance grid grid-cols-12 items-start gap-x-(--col-gap) pt-(--section)">
      <h2 id="at-a-glance" className="col-span-12 font-heading text-h2 font-normal text-ink lg:col-span-3">
        {t('at_a_glance')}
      </h2>
      <div className="col-span-12 mt-4 lg:col-span-9 lg:mt-0">
        {project.glance.result && (
          <p className="max-w-[34ch] text-balance font-heading text-result text-ink">{project.glance.result}</p>
        )}
        {metrics.length > 0 && (
          <>
            <p className="mt-7 text-label font-semibold text-ink">{real ? t('outcome_label') : t('in_numbers')}</p>
            <ul className="mt-2 grid border-t border-ink sm:grid-cols-2 sm:gap-x-(--col-gap)">
              {metrics.map((m) => (
                <li
                  key={`${m.value}|${m.label}`}
                  className="grid grid-cols-[5.5rem_minmax(0,1fr)] items-baseline gap-4 border-b border-line py-4 sm:grid-cols-[7rem_minmax(0,1fr)]"
                >
                  {/* Long values ("57 OLL, 21 PLL") drop a size so they never wrap. */}
                  <span
                    className={`font-heading leading-none tracking-[-0.015em] text-ink tabular-nums ${
                      [...m.value].length > 6 ? 'text-h4' : 'text-metric'
                    }`}
                  >
                    {m.value}
                  </span>
                  <span className="text-small text-muted">{m.label}</span>
                </li>
              ))}
            </ul>
          </>
        )}
        {project.skills.length > 0 && (
          <div className="mt-6 flex flex-wrap items-baseline gap-x-3 gap-y-2">
            <span className="text-label font-medium text-subtle">{t('skills')}</span>
            <ul className="flex flex-wrap gap-2">
              {project.skills.map((s) => (
                <li key={s} className="rounded-control bg-sunk px-2.5 py-1 text-small text-ink">
                  {s}
                </li>
              ))}
            </ul>
          </div>
        )}
        {project.techStack.length > 0 && (
          <div className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-2" data-print-hide>
            <span className="text-label font-medium text-subtle">{t('built_with')}</span>
            <ul className="flex flex-wrap gap-2">
              {project.techStack.map((tech) => (
                <li key={tech}>
                  <HoverPrefetchLink
                    href={`/lab?q=${encodeURIComponent(tech)}`}
                    className="inline-flex items-center justify-center rounded-control border border-line-strong px-2.5 py-1 text-small text-ink no-underline transition-colors duration-(--dur-hover) hover:border-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink pointer-coarse:min-h-touch pointer-coarse:min-w-touch"
                  >
                    {tech}
                  </HoverPrefetchLink>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
