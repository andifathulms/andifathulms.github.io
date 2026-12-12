import type { ReactNode } from 'react';
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { getPortfolioStats, getSelectedProjects, getStackGroups, getTrackProjects } from '@/lib/content';
import { statusOf } from '@/lib/project';
import { PROFILE, whatsappHref } from '@/lib/profile';
import { getProfile } from '@/lib/profile.server';
import { routeMetadata, SITE_URL } from '@/lib/site';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import HoverPrefetchLink from '@/components/HoverPrefetchLink';
import PrintButton from '@/components/PrintButton';
import StatusMark from '@/components/StatusMark';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'cv' });
  return routeMetadata({ locale, path: '/cv', title: t('title'), description: t('meta_description') });
}

function CvSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="cv-section grid gap-x-6 gap-y-2 border-t border-line py-5 sm:grid-cols-[9rem_minmax(0,1fr)]">
      <h2 className="text-label font-semibold text-ink">{title}</h2>
      <div className="min-w-0 space-y-4 text-small leading-relaxed text-prose">{children}</div>
    </section>
  );
}

export default async function CvPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'cv' });
  const tk = await getTranslations({ locale, namespace: 'contact' });

  const profile = await getProfile(locale);
  const stats = getPortfolioStats();
  const government = getTrackProjects('government', locale);
  const selectedLab = getSelectedProjects(locale, 'lab').slice(0, 6);
  const { groups } = getStackGroups(locale);
  const webUrl = `${SITE_URL}/${locale}/cv/`;
  const built = new Intl.DateTimeFormat(locale === 'id' ? 'id-ID' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());

  const contacts = [
    { label: PROFILE.email, href: `mailto:${PROFILE.email}`, nowrap: false },
    { label: PROFILE.whatsappDisplay, href: whatsappHref(tk('whatsapp_message')), nowrap: true },
    { label: PROFILE.linkedin.replace('https://', ''), href: PROFILE.linkedin, nowrap: false },
    { label: PROFILE.github.replace('https://', ''), href: PROFILE.github, nowrap: false },
    { label: SITE_URL.replace('https://', ''), href: SITE_URL, nowrap: false },
  ];

  return (
    <Container className="pb-(--section) pt-[clamp(1.5rem,1rem+2vw,3rem)] print:p-0">
      <div className="print-hide mx-auto mb-4 flex max-w-doc flex-wrap justify-end gap-3">
        <Button href={PROFILE.cvPdf} variant="primary" download>{t('download')}</Button>
        <PrintButton label={t('print')} />
      </div>

      <article className="cv-sheet mx-auto max-w-doc border border-line bg-sheet p-[clamp(1.25rem,0.5rem+3vw,3.5rem)]">
        <header className="cv-head pb-5">
          <span aria-hidden="true" className="cv-folio" />
          <h1 className="font-heading text-display text-ink">{PROFILE.name}</h1>
          <p className="mt-2 text-lead text-ink">{profile.headline}</p>
          <p className="text-small text-muted">
            {profile.location} · {profile.timezoneLabel}
          </p>
          <ul className="cv-contact print-no-href mt-3 flex flex-wrap gap-x-5 text-small">
            {contacts.map((c) => (
              <li key={c.href}>
                <a
                  href={c.href}
                  className={`inline-flex min-h-touch items-center text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink sm:min-h-0 ${
                    c.nowrap ? 'whitespace-nowrap' : '[overflow-wrap:anywhere]'
                  }`}
                >
                  {c.label}
                </a>
              </li>
            ))}
          </ul>
        </header>

        <CvSection title={t('summary_title')}>
          <p>{t('summary', { total: stats.total, government: stats.government, lab: stats.independent, live: stats.live })}</p>
        </CvSection>

        <CvSection title={t('experience_title')}>
          {profile.career.map((r) => (
            <div key={r.key} className="cv-role">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                <h3 className="font-semibold text-ink">
                  {r.role}, {r.org}
                </h3>
                <p className="tabular-nums text-muted">{r.range}</p>
              </div>
              <p className="text-muted">{[r.place, r.mode, r.unit, r.title].filter(Boolean).join(' · ')}</p>
              {r.body && <p className="mt-1">{r.body}</p>}
              {r.key === 'oikn' && (
                <>
                  <p className="mt-2 font-medium text-ink">{t('systems_title')}</p>
                  <ul className="mt-1 grid gap-x-6 sm:grid-cols-2">
                    {government.map((p) => {
                      const s = statusOf(p, locale);
                      return (
                        <li key={p.slug} className="grid grid-cols-[minmax(min-content,1fr)_minmax(0,max-content)] items-baseline gap-3 border-b border-line py-1">
                          <HoverPrefetchLink href={`/work/${p.slug}`} className="inline-flex min-h-touch items-center text-ink no-underline hover:underline sm:min-h-0">
                            {p.title}
                          </HoverPrefetchLink>
                          <StatusMark status={s.key} label={s.label} className="min-w-0 justify-end text-right" />
                        </li>
                      );
                    })}
                  </ul>
                </>
              )}
              <ul className="mt-2 list-disc space-y-1 ps-5 marker:text-subtle">
                {r.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </div>
          ))}
        </CvSection>

        <CvSection title={t('lab_title')}>
          <ul className="space-y-1.5">
            {selectedLab.map((p) => (
              <li key={p.slug} className="flex flex-wrap items-baseline justify-between gap-x-4">
                <span>
                  <HoverPrefetchLink href={`/work/${p.slug}`} className="font-medium text-ink no-underline hover:underline">
                    {p.title}
                  </HoverPrefetchLink>
                  <span className="text-muted">: {p.tagline}</span>
                </span>
                <span className="tabular-nums text-muted">{p.timeframe}</span>
              </li>
            ))}
          </ul>
          <p className="text-muted print:hidden">
            <HoverPrefetchLink href="/lab" className="inline-flex min-h-touch items-center text-ink underline decoration-line-strong underline-offset-4">
              {t('lab_more', { count: stats.independent - selectedLab.length })}
            </HoverPrefetchLink>
          </p>
        </CvSection>

        <CvSection title={t('stack_title')}>
          <dl className="space-y-1">
            {groups
              .filter((g) => g.tools.length > 0)
              .map((g) => (
                <div key={g.key} className="grid gap-x-3 sm:grid-cols-[11rem_minmax(0,1fr)]">
                  <dt className="font-medium text-ink">{g.label}</dt>
                  <dd>{g.tools.map((u) => `${u.name} ${u.count}`).join(' · ')}</dd>
                </div>
              ))}
          </dl>
        </CvSection>

        <CvSection title={t('education_title')}>
          <p>{profile.education}</p>
        </CvSection>

        <CvSection title={t('languages_title')}>
          <p>{profile.languages}</p>
        </CvSection>

        <p className="border-t border-line pt-4 text-label text-subtle">{t('web_version', { url: webUrl, date: built })}</p>
      </article>
    </Container>
  );
}
