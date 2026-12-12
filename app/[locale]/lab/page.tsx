import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { Metadata } from 'next';
import LabBrowser from '@/components/LabBrowser';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { getProjectSummaries, getSelectedProjects, getTrackProjects } from '@/lib/content';
import { TOPICS, topicLabel } from '@/lib/topics';
import { routeMetadata } from '@/lib/site';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'work' });
  return routeMetadata({
    locale,
    path: '/lab',
    title: t('lab_title'),
    description: t('lab_subtitle', { count: getTrackProjects('lab').length }),
  });
}

/**
 * The lab. LabBrowser gets every project as a card DTO (government included),
 * so a stack link from About or a case study (/lab?filter=all&q=Django) still
 * finds the government systems that use it.
 */
export default async function LabPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'work' });
  const th = await getTranslations({ locale, namespace: 'home' });
  const tl = await getTranslations({ locale, namespace: 'lab' });

  const projects = getProjectSummaries(locale);
  const lab = projects.filter((p) => p.track === 'lab');
  const govCount = projects.length - lab.length;
  const startHere = getSelectedProjects(locale, 'lab')
    .slice(0, 3)
    .map((p) => p.slug);
  const firstSentence = (s: string) => `${s.split('. ')[0].replace(/\.$/, '')}.`;

  return (
    <Container as="section" aria-labelledby="lab-h" className="pt-[clamp(2rem,1.2rem+3vw,3.5rem)]">
      <div className="grid grid-cols-12 items-end gap-x-(--col-gap) gap-y-4">
        <h1 id="lab-h" className="col-span-12 text-balance font-heading text-display text-ink nav:col-span-6">
          {th('lab.title')}
        </h1>
        <p className="col-span-12 pb-1.5 text-pretty text-body text-prose nav:col-span-6">
          {t('lab_subtitle', { count: lab.length })}
        </p>
      </div>
      <nav aria-label={tl('topics_nav')} className="mt-5 flex flex-wrap gap-x-6 text-small">
        {TOPICS.map((tp) => (
          <a
            key={tp.key}
            href={`#${tp.key}`}
            className="inline-flex min-h-touch items-center gap-1.5 text-ink underline decoration-line-strong decoration-1 underline-offset-[0.22em] hover:decoration-ink"
          >
            {topicLabel(tp.key, locale)}
            <span className="text-subtle">{lab.filter((p) => p.topics.includes(tp.key)).length}</span>
          </a>
        ))}
      </nav>

      <LabBrowser projects={projects} startHere={startHere} />

      <div className="mt-(--section) flex flex-wrap items-center justify-between gap-x-8 gap-y-4 border-t border-line pt-8">
        <div>
          <h2 className="font-heading text-h3 text-ink">{tl('gov_link_title')}</h2>
          <p className="mt-1 max-w-[30rem] text-small text-muted">{firstSentence(t('subtitle', { count: govCount }))}</p>
        </div>
        <Button href="/work" variant="secondary">
          {th('hero.cta_work')}
        </Button>
      </div>
    </Container>
  );
}
