import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import type { Project } from '@/lib/manifest';

/**
 * "Under the hood": closed by default. Open, it starts with a four-row spec
 * (stack, code, built, team) and then the MDX notes in two columns.
 */
export default async function HoodSheet({
  id,
  project,
  locale,
  children,
}: {
  id: string;
  project: Project;
  locale: string;
  children: ReactNode;
}) {
  const t = await getTranslations({ locale, namespace: 'case_study' });
  const l = locale === 'id' ? 'id' : 'en';
  const repos = project.repos.filter((r) => r.public);
  const team = project.team === 1 ? t('team_solo') : project.team ? t('team_n', { n: project.team }) : null;
  const dt = 'font-medium text-subtle';

  return (
    <section aria-labelledby={`${id}-h`} data-chapter={t('under_the_hood')} className="cs-chapter cs-hood-section">
      <div className="cs-hood-wrap">
        <details id={id} data-print-open className="cs-hood group border-y border-t-ink border-b-line">
          <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-3 focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-ink [&::-webkit-details-marker]:hidden">
            <span className="min-w-0">
              <h2 id={`${id}-h`} className="font-heading text-h3 font-normal text-ink">
                {t('under_the_hood')}
              </h2>
              <span className="mt-1 block text-label text-subtle">{t('under_the_hood_hint')}</span>
            </span>
            <span
              aria-hidden="true"
              className="font-heading text-h3 leading-none text-ink transition-transform duration-(--dur-state) group-open:rotate-45"
            >
              +
            </span>
          </summary>
          <div className="cs-hood-body pb-6">
            <dl className="grid gap-x-(--col-gap) gap-y-3 border-t border-line py-4 text-small sm:grid-cols-[8rem_minmax(0,1fr)]">
              <dt className={dt}>{t('stack')}</dt>
              <dd className="text-ink">{project.techStack.join(', ')}</dd>
              <dt className={dt}>{t('code_label')}</dt>
              <dd className="text-ink">
                {repos.length === 0
                  ? t('code_private')
                  : repos.map((repo, i) => (
                      <span key={repo.url}>
                        {i > 0 && ', '}
                        <a
                          href={repo.url}
                          className="inline-flex min-h-touch items-center underline decoration-line-strong underline-offset-4 hover:decoration-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                        >
                          {repo.label?.[l] || repo.url.replace(/^https:\/\/github\.com\//, '')}
                        </a>
                      </span>
                    ))}
              </dd>
              <dt className={dt}>{t('timeframe')}</dt>
              <dd className="text-ink">
                {project.timeframe} · {project.role}
              </dd>
              {team && (
                <>
                  <dt className={dt}>{t('team_label')}</dt>
                  <dd className="text-ink">{team}</dd>
                </>
              )}
            </dl>
            <div className="cs-hood-notes">{children}</div>
          </div>
        </details>
      </div>
    </section>
  );
}
