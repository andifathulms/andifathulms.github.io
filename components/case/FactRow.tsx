import { getTranslations } from 'next-intl/server';
import type { Project } from '@/lib/manifest';
import { statusOf } from '@/lib/project';
import { CONTACT } from '@/lib/site';
import { hostOf } from '@/lib/case-study';
import { Button } from '@/components/ui/Button';
import StatusMark from '@/components/StatusMark';

interface Action {
  href: string;
  label: string;
  primary?: boolean;
  hint?: string;
}

/**
 * The case-study masthead facts (DESIGN-SPEC §5.11): Status · Primary users ·
 * My role · Built, then the actions. Every action leads somewhere real: no
 * button for a missing URL, no GitHub button for a private repo, no external-link glyphs,
 * and at most one filled button (only for a public live site).
 */
export default async function FactRow({ project, locale }: { project: Project; locale: string }) {
  const t = await getTranslations({ locale, namespace: 'case_study' });
  const l = locale === 'id' ? 'id' : 'en';
  const status = statusOf(project, locale);

  // The status line: the project's own note first, else the release state.
  // The mark under it shows the bare status word (status.word), so the note never appears twice.
  const release =
    status.note ??
    (status.key === 'staging'
      ? t('release_staging')
      : status.key === 'private' || status.key === 'unreleased'
        ? t('release_waiting')
        : t('release_production'));

  const actions: Action[] = [];
  if (status.key === 'live' && status.url) {
    actions.push({ href: status.url, label: t('view_live'), primary: true });
  } else if (status.key === 'registration' && status.url) {
    actions.push({ href: status.url, label: t('view_live'), hint: t('access_registration_hint') });
  } else if (status.key === 'internal' && status.url) {
    actions.push({
      href: status.url,
      label: t('staff_signin'),
      hint: project.track === 'government' ? t('login_hint', { host: hostOf(status.url) }) : t('access_internal_hint'),
    });
  } else if (status.key === 'staging' && status.url) {
    actions.push({ href: status.url, label: t('view_staging'), hint: t('staging_hint') });
  } else if (project.track === 'government' || status.key === 'private') {
    // Nothing to open: offer a walkthrough instead of a dead link.
    actions.push({
      href: `mailto:${CONTACT.email}?subject=${encodeURIComponent(t('walkthrough_subject', { title: project.title }))}`,
      label: t('walkthrough'),
    });
  }
  for (const repo of project.repos.filter((r) => r.public)) {
    actions.push({
      href: repo.url,
      label: repo.label ? t('view_repo', { label: repo.label[l] || repo.label.en }) : t('view_github'),
    });
  }

  const launched = project.dates.launched
    ? new Intl.DateTimeFormat(l === 'id' ? 'id-ID' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(
        new Date(`${project.dates.launched}T00:00:00`)
      )
    : null;

  return (
    <div className="cs-facts">
      <dl>
        <div>
          <dt>{t('status_note_label')}</dt>
          <dd>
            <span className="block">{release}</span>
            <StatusMark className="mt-1" status={status.key} label={status.word} />
          </dd>
        </div>
        <div>
          <dt>{t('primary_users')}</dt>
          <dd>{project.glance.for}</dd>
        </div>
        <div>
          <dt>{t('role')}</dt>
          <dd>{project.role}</dd>
        </div>
        <div>
          <dt>{t('timeframe')}</dt>
          <dd>
            <span className="tabular-nums">{project.timeframe}</span>
            {launched && <span className="block text-muted">{t('live_since', { date: launched })}</span>}
          </dd>
        </div>
      </dl>
      {actions.length > 0 && (
        <div className="cs-actions" data-print-hide>
          {actions.map((a) => (
            <div key={a.href + a.label} className="flex flex-col gap-1.5">
              <Button
                href={a.href}
                variant={a.primary ? 'primary' : 'secondary'}
                className="w-full justify-center text-small"
              >
                {a.label}
              </Button>
              {a.hint && <span className="text-label leading-snug text-subtle">{a.hint}</span>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
