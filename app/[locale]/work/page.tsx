import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { Metadata } from 'next';
import WorkIndex from '@/components/WorkIndex';
import type { DossierItem } from '@/components/Dossier';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { getTrackProjects, toCardDTO } from '@/lib/content';
import { statusOf } from '@/lib/project';
import { exhibitOf, outcomeOf, registerSummary } from '@/lib/register';
import { CONTACT, routeMetadata } from '@/lib/site';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'work' });
  const count = getTrackProjects('government').length;
  return routeMetadata({
    locale,
    path: '/work',
    title: t('title'),
    description: t('subtitle', { count }),
  });
}

/**
 * The government track as a register: a ruled list, and beside it the dossier
 * of the system under the pointer or keyboard focus. Most of these systems sit
 * behind a login, so this page and the case studies are the public record.
 */
export default async function WorkPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'work' });
  const th = await getTranslations({ locale, namespace: 'home' });
  const tc = await getTranslations({ locale, namespace: 'case_study' });

  const projects = getTrackProjects('government', locale);
  const labCount = getTrackProjects('lab').length;

  const items: DossierItem[] = projects.map((p) => {
    const status = statusOf(p, locale);
    const isPrivate = status.key === 'private';
    return {
      slug: p.slug,
      title: p.title,
      domain: p.domain ?? '',
      problem: p.problem,
      timeframe: p.timeframe,
      glance: p.glance,
      outcome: outcomeOf(p),
      // label is the statusNote in this locale when there is one, else the status word.
      status: { key: status.key, label: status.label },
      isPrivate,
      image: exhibitOf(p),
      thumbSm: p.thumbSm ?? p.thumb,
      // PrivateCover shows the DTO's coverFact (outcome → headline metric with a value, else metrics[0]).
      cover: toCardDTO(p, locale),
      walkthroughHref: isPrivate
        ? `mailto:${CONTACT.email}?subject=${encodeURIComponent(tc('walkthrough_subject', { title: p.title }))}`
        : null,
    };
  });

  // The home register's sentence: the same helper, counts and keys.
  const summary = registerSummary(projects, locale, {
    total: (count) => th('register.total', { count }),
    part: (bucket, count) => th(`register.part_${bucket}`, { count }),
  });
  const preloadSrc = items[0]?.image?.src;

  return (
    <>
      {preloadSrc && (
        // React hoists this into <head>. Desktop only: the dossier is display:none on phones.
        <link rel="preload" as="image" href={preloadSrc} media="(min-width: 1024px)" fetchPriority="high" />
      )}
      <Container as="section" aria-labelledby="work-h" className="pt-[clamp(2rem,1.2rem+3vw,3.5rem)]">
        <div className="grid grid-cols-12 items-end gap-x-(--col-gap) gap-y-4">
          <h1 id="work-h" className="col-span-12 font-heading text-display text-ink min-[900px]:col-span-6">
            {t('title')}
          </h1>
          <p className="col-span-12 pb-1.5 text-pretty text-body text-prose min-[900px]:col-span-6">
            {t('subtitle', { count: projects.length })}
          </p>
        </div>
        <p className="mt-6 text-small text-muted">{summary}</p>

        <WorkIndex
          items={items}
          listLabel={t('list_label', { count: projects.length })}
          hint={t('dossier_hint')}
          labels={{
            for: tc('for'),
            result: tc('result'),
            inNumbers: t('in_numbers'),
            status: t('col_status'),
            read: th('flagship.read'),
            walkthrough: tc('walkthrough'),
            privateLine: tc('private_line'),
          }}
        />

        <div className="mt-(--section) flex flex-wrap items-center justify-between gap-x-8 gap-y-4 border-t border-line pt-8">
          <div>
            <h2 className="font-heading text-h3 text-ink">{t('lab_link_title')}</h2>
            <p className="mt-1 max-w-[30rem] text-small text-muted">{t('lab_subtitle', { count: labCount })}</p>
          </div>
          <Button href="/lab" variant="secondary">
            {t('lab_link')}
          </Button>
        </div>
      </Container>
    </>
  );
}
