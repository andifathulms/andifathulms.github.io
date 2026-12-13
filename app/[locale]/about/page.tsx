import { existsSync } from 'fs';
import path from 'path';
import type { ReactNode } from 'react';
import Image from 'next/image';
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { getPortfolioStats, getStackGroups, getTrackProjects } from '@/lib/content';
import { statusOf } from '@/lib/project';
import { PROFILE } from '@/lib/profile';
import { getProfile } from '@/lib/profile.server';
import { routeMetadata } from '@/lib/site';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { Sheet } from '@/components/ui/Sheet';
import { TextLink } from '@/components/ui/TextLink';
import HoverPrefetchLink from '@/components/HoverPrefetchLink';
import LocalTime from '@/components/LocalTime';
import StackUsageList from '@/components/StackUsageList';
import StatusMark from '@/components/StatusMark';
import BioToggle from '@/components/about/BioToggle';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'about' });
  return routeMetadata({ locale, path: '/about', title: t('title'), description: t('intro') });
}

const H2 = 'font-heading text-h2 font-normal text-ink text-balance';

function Fact({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[7rem_minmax(0,1fr)] gap-x-3 py-3">
      <dt className="text-label font-medium text-subtle">{term}</dt>
      <dd className="text-small text-ink">{children}</dd>
    </div>
  );
}

export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'about' });
  const tcv = await getTranslations({ locale, namespace: 'cv' });
  const tk = await getTranslations({ locale, namespace: 'contact' });

  const profile = await getProfile(locale);
  const stats = getPortfolioStats();
  const government = getTrackProjects('government', locale);
  const labLive = getTrackProjects('lab', locale).filter((p) => statusOf(p, locale).live).length;
  const { groups, excluded } = getStackGroups(locale);
  const hasPhoto = existsSync(path.join(process.cwd(), 'public', PROFILE.portrait));
  const list = new Intl.ListFormat(locale === 'id' ? 'id' : 'en', { type: 'conjunction' });

  return (
    <Container className="pb-(--section) pt-[clamp(1.5rem,1rem+2vw,3rem)]">
      <div className="grid grid-cols-12 gap-x-(--col-gap)">
        {/* 1. Name and headline */}
        <header className="col-span-12 lg:col-span-7 lg:row-start-1">
          <h1 className="font-heading text-display text-ink">{PROFILE.name}</h1>
          <p className="mt-4 font-heading text-standfirst text-prose">{profile.headline}</p>
        </header>

        {/* 2. Fact sheet: sticky on desktop, second on mobile */}
        <aside
          aria-label={t('fact_sheet')}
          className="col-span-12 mt-8 lg:col-span-4 lg:col-start-9 lg:row-span-2 lg:row-start-1 lg:mt-0"
        >
          <div className="lg:sticky lg:top-[calc(var(--header-h)+2rem)]">
            <Sheet className="p-5">
              <div className="relative aspect-[4/5] overflow-hidden border border-line bg-sunk">
                {hasPhoto ? (
                  <Image
                    src={PROFILE.portrait}
                    alt={PROFILE.name}
                    fill
                    loading="eager"
                    sizes="(min-width: 1024px) 22rem, 100vw"
                    className="origin-[52%_14%] scale-[1.6] object-cover"
                  />
                ) : (
                  <span className="flex h-full items-center justify-center font-heading text-[4rem] text-ink">AF</span>
                )}
              </div>
              <p className="mt-4 font-heading text-h4 text-ink">{PROFILE.name}</p>
              <p className="text-small text-muted">{profile.headline}</p>
              <dl className="mt-4 divide-y divide-line border-t border-ink">
                <Fact term={t('fact_works_at')}>
                  {PROFILE.employer.name}
                  <span className="block text-muted">{profile.directorate}</span>
                </Fact>
                <Fact term={t('fact_based_in')}>
                  {profile.location}
                  {/* "WITA, UTC+8, 14:05 local time"; "WITA, UTC+8" until the time is known (globals.css .clock-line) */}
                  <span className="clock-line block text-muted">
                    {profile.timezoneLabel}
                    <span className="clock-live">
                      , {t.rich('local_time', { clock: () => <LocalTime locale={locale} /> })}
                    </span>
                  </span>
                </Fact>
                <Fact term={tcv('languages_title')}>{profile.languages}</Fact>
                <Fact term={t('availability_label')}>
                  <span className="inline-flex items-baseline gap-2">
                    <span aria-hidden="true" className="inline-block size-2 shrink-0 rounded-full bg-live" />
                    {profile.availability}
                  </span>
                </Fact>
                <Fact term={t('fact_links')}>
                  <span className="flex flex-col">
                    <TextLink href={`mailto:${PROFILE.email}`} className="inline-flex min-h-touch items-center [overflow-wrap:anywhere]">
                      {PROFILE.email}
                    </TextLink>
                    <TextLink href={PROFILE.linkedin} className="inline-flex min-h-touch items-center">LinkedIn</TextLink>
                    <TextLink href={PROFILE.github} className="inline-flex min-h-touch items-center">GitHub</TextLink>
                  </span>
                </Fact>
              </dl>
              <div className="mt-5 flex flex-wrap gap-3">
                <Button href="/cv" variant="primary">{tk('cv_view')}</Button>
                <Button href={PROFILE.cvPdf} variant="secondary" download>{tk('cv_pdf')}</Button>
              </div>
            </Sheet>
          </div>
        </aside>

        {/* 3. The story */}
        <div className="col-span-12 mt-12 lg:col-span-7 lg:row-start-2 lg:mt-10">
          <section aria-labelledby="bio">
            <h2 id="bio" className="sr-only">{t('bio_title')}</h2>
            <BioToggle
              short={[t('bio_short')]}
              long={[t('bio_1'), t('bio_2'), t('bio_3'), t('bio_4')]}
              labels={{
                group: t('bio_versions'),
                short: t('bio_short_label'),
                long: t('bio_long_label'),
                copy: t('bio_copy'),
                copied: t('bio_copied'),
                copiedAnnouncement: t('bio_copied_announcement'),
                copyFailed: tk('copy_failed'),
              }}
            />
          </section>

          <section aria-labelledby="at-oikn" className="mt-16">
            <h2 id="at-oikn" className={H2}>{t('h_oikn')}</h2>
            <p className="mt-2 text-body text-muted">{t('oikn_note', { count: government.length })}</p>
            <ul className="mt-5 grid border-t border-ink sm:grid-cols-2 sm:gap-x-(--col-gap)">
              {government.map((p) => {
                const s = statusOf(p, locale);
                return (
                  <li key={p.slug} className="border-b border-line">
                    <HoverPrefetchLink
                      href={`/work/${p.slug}`}
                      className="group flex min-h-14 flex-col justify-center gap-0.5 py-2 no-underline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink"
                    >
                      <span className="font-heading text-h4 text-ink underline-offset-4 group-hover:underline">{p.title}</span>
                      <StatusMark status={s.key} label={s.label} />
                    </HoverPrefetchLink>
                  </li>
                );
              })}
            </ul>
          </section>

          <section aria-labelledby="career" className="mt-16">
            <h2 id="career" className={H2}>{t('h_career')}</h2>
            <ol className="mt-5 border-t border-ink">
              {profile.career.map((r) => (
                <li
                  key={r.key}
                  className="grid gap-x-(--col-gap) gap-y-1 border-b border-line py-5 sm:grid-cols-[10rem_minmax(0,1fr)]"
                >
                  <div className="text-label font-medium text-muted tabular-nums">
                    {r.range}
                    {r.current && (
                      <span className="mt-1 flex items-center gap-1.5 text-ink">
                        <span aria-hidden="true" className="size-2 rounded-full bg-live" />
                        {t('current')}
                      </span>
                    )}
                  </div>
                  <div>
                    <h3 className="text-body font-semibold text-ink">
                      {r.role}, {r.org}
                    </h3>
                    <p className="text-small text-muted">{[r.place, r.mode, r.unit].filter(Boolean).join(' · ')}</p>
                    {r.alongside && <p className="mt-1 text-label text-subtle">{t('alongside', { org: r.alongside })}</p>}
                    {(() => {
                      // The CV's current-role line points "below" to its system list and
                      // ends in a colon; on About the systems sit above, and the points follow.
                      const body = r.current ? t('oikn_body') : r.body || r.points[0];
                      return (
                        <>
                          <p className="mt-2 max-w-measure text-body text-prose">{body}</p>
                          {body.endsWith(':') && r.points.length > 0 && (
                            <ul className="mt-2 max-w-measure list-disc space-y-1.5 pl-5 text-body text-prose marker:text-subtle">
                              {r.points.map((pt) => (
                                <li key={pt}>{pt}</li>
                              ))}
                            </ul>
                          )}
                        </>
                      );
                    })()}
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section aria-labelledby="education" className="mt-16">
            <h2 id="education" className={H2}>{tcv('education_title')}</h2>
            <p className="mt-4 border-t border-ink pt-4 text-body text-prose">{profile.education}</p>
          </section>

          {/* The walasuji, with the one sentence that explains it (DESIGN-SPEC §4.4, placement 3). */}
          <figure className="mt-16 flex flex-col gap-5 border-t border-line pt-6 sm:flex-row sm:items-center sm:gap-8">
            <div aria-hidden="true" className="relative size-48 shrink-0 border border-line text-ink">
              <span className="pattern-walasuji inset-0 [--tile:4rem]" />
            </div>
            <figcaption className="max-w-[28rem] text-body text-prose">{t('walasuji_note')}</figcaption>
          </figure>

          <section aria-labelledby="after-hours" className="mt-16">
            <h2 id="after-hours" className={H2}>{t('h_after_hours')}</h2>
            <p className="mt-4 text-body text-prose">
              {t('after_hours_note', { count: stats.independent, live: labLive })}{' '}
              <TextLink href="/lab">{t('lab_link')}</TextLink>
            </p>
          </section>

          <section aria-labelledby="tools" className="mt-16">
            <h2 id="tools" className={H2}>{t('stack_title')}</h2>
            <p className="mt-2 max-w-measure text-body text-muted">{t('stack_note', { total: stats.total })}</p>
            {groups.map((g) => (
              <div key={g.key} className="mt-8">
                <h3 className="border-b border-ink pb-2 text-label font-semibold text-ink">{g.label}</h3>
                {g.tools.length > 0 && (
                  <StackUsageList items={g.tools} countLabel={(count) => t('stack_systems', { count })} />
                )}
                {g.once.length > 0 && (
                  <p className="mt-3 text-small text-muted">
                    {t('stack_once', { list: list.format(g.once.map((u) => u.name)) })}
                  </p>
                )}
              </div>
            ))}
            {excluded.length > 0 && (
              <p className="mt-6 text-small text-subtle">{t('stack_excluded', { list: list.format(excluded) })}</p>
            )}
          </section>
        </div>
      </div>
    </Container>
  );
}
