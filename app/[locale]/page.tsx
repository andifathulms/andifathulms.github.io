import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { Metadata } from 'next';
import BindingStrip from '@/components/BindingStrip';
import CareerRecord from '@/components/CareerRecord';
import FirstScreen from '@/components/FirstScreen';
import GovRegister, { type RegisterRow } from '@/components/GovRegister';
import LabMap, { type LabMapRow } from '@/components/LabMap';
import LocalTime from '@/components/LocalTime';
import PreviewPane, { type PreviewItem } from '@/components/PreviewPane';
import SwapScope from '@/components/SwapScope';
import { Container } from '@/components/ui/Container';
import { careerAxis, careerRoles, type CvEntry } from '@/lib/career';
import { getShowcase, getTrackProjects, toCardDTO, type Project } from '@/lib/content';
import { statusOf } from '@/lib/project';
import { exhibitOf, headlineOf, headlineText, hostOf, registerSummary } from '@/lib/register';
import type { ProblemShape } from '@/lib/shapes';
import { PERSON, routeMetadata } from '@/lib/site';
import { SHAPE_DESC } from '@/lib/topics';

/** Lab map order (DESIGN-SPEC §6.1 H5). */
const MAP_ORDER: ProblemShape[] = ['workflow', 'data', 'tool', 'explainer', 'game'];

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'home' });
  const title = t('meta_title');
  const base = routeMetadata({ locale, path: '', title, description: t('hero.subheadline') });
  // `absolute` skips the layout's "%s — AFM Studio" template: the name leads the tab.
  return {
    ...base,
    title: { absolute: title },
    openGraph: { ...base.openGraph, title },
    twitter: { ...base.twitter, title },
  };
}

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations({ locale, namespace: 'home' });
  const tw = await getTranslations({ locale, namespace: 'work' });
  const tn = await getTranslations({ locale, namespace: 'nav' });
  const tcv = await getTranslations({ locale, namespace: 'cv' });
  const tcvEn = await getTranslations({ locale: 'en', namespace: 'cv' });
  const tp = await getTranslations({ locale, namespace: 'profile' });

  const government = getTrackProjects('government', locale);
  const lab = getTrackProjects('lab', locale);
  const showcase = getShowcase();
  const activeSlug =
    government.find((p) => p.slug === showcase.homePreview)?.slug ?? government[0]?.slug ?? '';

  // One status per project, in the page's language: label = statusNote, else the status word.
  const statusFor = (p: Project) => {
    const s = statusOf(p, locale);
    return { key: s.key, label: s.label };
  };

  // H2 — the register and its preview plate
  const rows: RegisterRow[] = government.map((p) => ({
    slug: p.slug,
    title: p.title,
    domain: p.domain ?? '',
    headline: headlineOf(p),
    status: statusFor(p),
    timeframe: p.timeframe,
    thumbSm: p.thumbSm ?? p.thumb,
    cover: toCardDTO(p, locale),
  }));
  const previews: PreviewItem[] = government.map((p) => ({
    slug: p.slug,
    title: p.title,
    domain: p.domain ?? '',
    headline: headlineText(headlineOf(p)),
    status: statusFor(p),
    host: hostOf(statusOf(p, locale)),
    image: exhibitOf(p),
    cover: toCardDTO(p, locale),
  }));
  const summary = registerSummary(government, locale, {
    total: (count) => t('register.total', { count }),
    part: (bucket, count) => t(`register.part_${bucket}`, { count }),
  });
  const preloadSrc = previews.find((i) => i.slug === activeSlug)?.image?.src;

  // H3 — career record, from the same cv.experience the CV page prints
  const roles = careerRoles(tcvEn.raw('experience') as CvEntry[], tcv.raw('experience') as CvEntry[], locale);
  const since = Math.min(...roles.map((r) => Number(r.start.slice(0, 4))));

  // H5 — the lab by problem shape (lab projects only: no system twice on home)
  const mapRows: LabMapRow[] = MAP_ORDER.map((shape) => {
    // getTrackProjects('lab') is already showcase.selected first, then newest.
    const items = lab.filter((p) => p.problemShape === shape);
    const govCount = government.filter((p) => p.problemShape === shape).length;
    return {
      key: shape,
      label: tw(`shape_${shape}`),
      desc: SHAPE_DESC[shape][locale === 'id' ? 'id' : 'en'],
      count: items.length,
      examples: items.slice(0, 4).map((p) => ({ slug: p.slug, title: p.title })),
      also: govCount > 0 ? t('lab.map_also', { count: govCount }) : null,
      all: items.length > 4 ? { href: `/lab?type=${shape}`, label: t('lab.map_all', { count: items.length }) } : null,
    };
  }).filter((row) => row.count > 0);

  return (
    <>
      {preloadSrc && (
        // React hoists this into <head>. Desktop only: the pane is display:none on phones.
        <link rel="preload" as="image" href={preloadSrc} media="(min-width: 1024px)" fetchPriority="high" />
      )}

      <FirstScreen
        name={PERSON.name}
        location={t('hero.location')}
        localTime={t.rich('hero.local_time', { clock: () => <LocalTime locale={locale} /> })}
        claim={t.raw('hero.headline').replace(/<\/?em>/g, '')}
        sub={t('hero.subheadline')}
        cv={t('hero.cta_cv_view')}
        contact={tn('contact')}
        availability={tp('availability')}
      />

      <Container as="section" aria-labelledby="reg-h" className="pt-[clamp(2.25rem,1.5rem+2.4vw,3.25rem)]">
        <div className="grid grid-cols-12 items-end gap-x-(--col-gap) gap-y-3">
          <h2 id="reg-h" className="col-span-12 font-heading text-h2 text-ink lg:col-span-7">
            {t('register.title')}
          </h2>
          <p className="col-span-12 text-small text-muted lg:col-span-5">{summary}</p>
        </div>
        <SwapScope className="mt-6 grid grid-cols-12 items-start gap-x-(--col-gap)">
          <GovRegister
            rows={rows}
            activeSlug={activeSlug}
            columns={{
              system: t('register.col_system'),
              number: t('register.col_number'),
              status: t('register.col_status'),
            }}
            listLabel={t('register.title')}
            foot={{
              href: '/work',
              label: t('flagship.view_all', { count: government.length }),
              note: t('register.note'),
            }}
          />
          <PreviewPane items={previews} defaultSlug={activeSlug} onScreen={t('register.on_screen')} />
        </SwapScope>
      </Container>

      <Container>
        <CareerRecord
          title={t('career.title', { year: since })}
          link={{ href: '/cv', label: t('career.link') }}
          columns={{ org: t('career.col_org'), role: t('career.col_role'), years: t('career.col_years') }}
          roles={roles}
          axis={careerAxis(roles)}
          education={{ label: tcv('education_title'), text: `${tcv('education').split(' · ').join(', ')}.` }}
        />
      </Container>

      <Container>
        <BindingStrip />
      </Container>

      <Container>
        <LabMap
          title={t('lab.map_title', { count: lab.length })}
          deck={t('lab.subtitle')}
          rows={mapRows}
          foot={{ text: t('lab.map_foot'), href: '/lab', label: t('lab.view_all') }}
        />
      </Container>
    </>
  );
}
