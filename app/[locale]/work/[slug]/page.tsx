import { Fragment, ViewTransition, type ReactNode } from 'react';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { MDXRemote } from 'next-mdx-remote/rsc';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import {
  getAllProjectSlugs,
  getProject,
  getProjectContent,
  getTrackProjects,
  readingTimeMinutes,
  slugify,
  splitUnderTheHood,
  toCardDTO,
} from '@/lib/content';
import type { ResolvedScreen } from '@/lib/manifest';
import { statusOf } from '@/lib/project';
import {
  hostOf,
  isSeedCaption,
  placeScreens,
  planBuiltChapter,
  splitChapters,
  trackPosition,
  type Decision,
} from '@/lib/case-study';
import { CONTACT, SITE_URL, routeMetadata } from '@/lib/site';
import { Container } from '@/components/ui/Container';
import { Arrow } from '@/components/ui/Arrow';
import TrackMark from '@/components/TrackMark';
import PrivateCover from '@/components/PrivateCover';
import ScreenshotGallery from '@/components/ScreenshotGallery';
import FactRow from '@/components/case/FactRow';
import CaseHero from '@/components/case/CaseHero';
import GlanceBand from '@/components/case/GlanceBand';
import DecisionIndex from '@/components/case/DecisionIndex';
import { DetailFigure, PlateFigure } from '@/components/case/DetailFigure';
import HoodSheet from '@/components/case/HoodSheet';
import HoodOpener from '@/components/case/HoodOpener';
import NextCard from '@/components/case/NextCard';
import RunningHead from '@/components/case/RunningHead';
import Lightbox from '@/components/case/Lightbox';
import { serifItalic } from './fonts';

const HOOD_ID = 'under-the-hood';

// Flatten heading children to a string so the anchor id matches the contents list.
function nodeText(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(nodeText).join('');
  if (node && typeof node === 'object' && 'props' in node) {
    return nodeText((node as { props: { children?: ReactNode } }).props.children);
  }
  return '';
}

const mdxComponents = {
  h2: ({ children }: { children?: ReactNode }) => <h2 id={slugify(nodeText(children))}>{children}</h2>,
  h3: ({ children }: { children?: ReactNode }) => <h3 id={slugify(nodeText(children))}>{children}</h3>,
};

function Prose({ source }: { source: string }) {
  return source ? <MDXRemote source={source} components={mdxComponents} /> : null;
}

export function generateStaticParams() {
  const slugs = getAllProjectSlugs();
  return routing.locales.flatMap((locale) => slugs.map((slug) => ({ locale, slug })));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { slug, locale } = await params;
  const project = getProject(slug, locale);
  if (!project) return {};
  // Every project has its own share image per locale from app/og/[file]/route.tsx (phase 2, CONTRACTS §3.9).
  return routeMetadata({
    locale,
    path: `/work/${slug}`,
    title: project.title,
    description: project.tagline,
    image: `/og/${slug}-${locale}.png`,
    type: 'article',
  });
}

interface FigureLabels {
  enlarge: (alt: string) => string;
  detail: (caption: string) => string;
  dataNote: (shot: ResolvedScreen) => string | null;
}

/** "What I built": prose blocks with the figures each decision earns. */
function BuiltChapter({
  built,
  figuresFor,
  indexOf,
  indexLabel,
  labels,
}: {
  built: { intro: string; decisions: Decision[] };
  figuresFor: Map<number, ResolvedScreen[]>;
  indexOf: Map<string, number>;
  indexLabel: string;
  labels: FigureLabels;
}) {
  return planBuiltChapter(built, figuresFor).map((block, i) => {
    if (block.kind === 'prose') {
      return (
        <div key={`p${i}`} className="cs-block cs-prose">
          {block.intro && <Prose source={block.intro} />}
          {block.withIndex && <DecisionIndex decisions={built.decisions} label={indexLabel} />}
          {block.decisions.map((d) => (
            <Fragment key={d.slug}>
              <h3 id={d.slug}>{d.title}</h3>
              <Prose source={d.body} />
            </Fragment>
          ))}
        </div>
      );
    }
    const s = block.shot;
    const common = {
      shot: s,
      id: `fig-${block.decision}-${i}`,
      lightboxIndex: indexOf.get(s.src) ?? 0,
      enlargeLabel: labels.enlarge(s.alt),
      dataNote: labels.dataNote(s),
    };
    return s.detail ? (
      <DetailFigure key={common.id} {...common} detail={s.detail} lead={s.caption ? labels.detail(s.caption) : ''} />
    ) : (
      <PlateFigure key={common.id} {...common} lead={s.caption} />
    );
  });
}

export default async function CaseStudyPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { slug, locale } = await params;
  setRequestLocale(locale);

  const project = getProject(slug, locale);
  if (!project) notFound();
  const content = getProjectContent(slug, locale) ?? getProjectContent(slug, 'en');
  if (!content) notFound();
  const { main, hood } = splitUnderTheHood(content);
  const { lead, chapters } = splitChapters(main);

  const t = await getTranslations({ locale, namespace: 'case_study' });

  const isGov = project.track === 'government';
  const list = getTrackProjects(project.track, locale);
  const pos = trackPosition(list, slug);
  const status = statusOf(project, locale);

  // A caption still equal to the file-name seed (phase 02) names a file, not
  // what the screen shows: print no caption until the intake writes one. The
  // alt stays (it is the link's name).
  const gallery = project.gallery.map((s) => (isSeedCaption(s.src, s.caption) ? { ...s, caption: '' } : s));
  const built = chapters.find((c) => c.built)?.built ?? null;
  const screens = placeScreens(gallery, project.hero, built?.decisions.length ?? 0);

  const labels: FigureLabels = {
    enlarge: (alt) => t('gallery_enlarge', { caption: alt }),
    detail: (caption) => t('detail_caption', { caption }),
    dataNote: (s) => (s.data === 'demo' ? t('screen_demo') : s.data === 'blurred' ? t('screen_blurred') : null),
  };

  const contents = [
    ...chapters.flatMap((c) => [
      { slug: c.slug, text: c.title, level: 2 as const },
      ...(c.built?.decisions ?? []).map((d) => ({ slug: d.slug, text: d.title, level: 3 as const })),
    ]),
    ...(hood ? [{ slug: HOOD_ID, text: t('under_the_hood'), level: 2 as const }] : []),
    ...(screens.more.length ? [{ slug: 'more-screens', text: t('more_screens'), level: 2 as const }] : []),
  ];

  const canonical = `${SITE_URL}/${locale}/work/${slug}/`;

  return (
    <>
      <RunningHead
        title={project.title}
        readingTime={t('min_read', { min: readingTimeMinutes(main) })}
        contentsLabel={t('contents')}
        items={contents}
      />

      <ViewTransition
        key={slug}
        enter={{ 'nav-forward': 'nav-forward', 'nav-back': 'nav-back', default: 'none' }}
        exit={{ 'nav-forward': 'nav-forward', 'nav-back': 'nav-back', default: 'none' }}
        default="none"
      >
        <article className={`cs-article ${serifItalic.variable}`}>
          <Container>
            {/* A div, not <header>: the masthead is page content, not site chrome. */}
            <div data-masthead className="pt-[clamp(1rem,0.6rem+1.4vw,1.75rem)]">
              <div className="flex items-center justify-between gap-4 text-small text-muted" data-print-hide>
                <Link
                  href={isGov ? '/work' : '/lab'}
                  transitionTypes={['nav-back']}
                  className="group inline-flex min-h-touch items-center gap-2 font-medium text-ink no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                >
                  <Arrow direction="back" />
                  <TrackMark track={project.track} />
                  <span className="underline-offset-4 group-hover:underline">{t(isGov ? 'crumb_gov' : 'crumb_lab')}</span>
                </Link>
                {pos.index >= 0 && (
                  <span className="tabular-nums">
                    {t(isGov ? 'position_gov' : 'position_lab', { i: pos.index + 1, n: pos.total })}
                  </span>
                )}
              </div>
              <p className="cs-print-only text-small">{t('print_byline')}</p>
              <h1 className="mt-4 text-balance font-heading text-display text-ink">{project.title}</h1>
              <p className="mt-4 max-w-[44rem] text-pretty font-heading text-standfirst text-prose">{project.tagline}</p>
              <FactRow project={project} locale={locale} />
            </div>

            {screens.hero ? (
              <CaseHero
                slug={project.slug}
                shot={screens.hero}
                host={status.url ? hostOf(status.url) : null}
                enlargeLabel={labels.enlarge(screens.hero.alt)}
              />
            ) : (
              <figure className="cs-hero">
                <ViewTransition name={`shot-${project.slug}`} share="morph" default="none">
                  <div>
                    <PrivateCover project={toCardDTO(project, locale)} size="lg" instance="hero" />
                  </div>
                </ViewTransition>
                <figcaption className="mt-4 max-w-(--measure) text-body text-prose">{t('private_line')}</figcaption>
              </figure>
            )}

            <GlanceBand project={project} locale={locale} />

            <div className="cs-reading">
              {lead && (
                <div className="cs-chapter">
                  <div className="cs-block cs-prose">
                    <Prose source={lead} />
                  </div>
                </div>
              )}
              {chapters.map((ch) => (
                <section key={ch.slug} aria-labelledby={ch.slug} data-chapter={ch.title} className="cs-chapter">
                  <h2 id={ch.slug} className="cs-chapter-h">
                    {ch.title}
                  </h2>
                  {ch.built ? (
                    <BuiltChapter
                      built={ch.built}
                      figuresFor={screens.figuresFor}
                      indexOf={screens.indexOf}
                      indexLabel={t('key_decisions')}
                      labels={labels}
                    />
                  ) : (
                    <div className="cs-block cs-prose">
                      <Prose source={ch.body} />
                    </div>
                  )}
                </section>
              ))}

              {hood && (
                <HoodSheet id={HOOD_ID} project={project} locale={locale}>
                  <MDXRemote source={hood} components={mdxComponents} />
                </HoodSheet>
              )}

              {screens.more.length > 0 && (
                <ScreenshotGallery
                  shots={screens.more}
                  title={t('more_screens')}
                  indexOf={screens.indexOf}
                  enlarge={labels.enlarge}
                  dataNote={labels.dataNote}
                />
              )}
            </div>

            {pos.next && (
              <NextCard
                next={pos.next}
                prev={pos.prev}
                nextPosition={pos.nextIndex + 1}
                total={pos.total}
                track={project.track}
                locale={locale}
              />
            )}

            {/* Paper only: who wrote this and how to reach him. */}
            <div className="cs-print-only print-no-href mt-8 border-t border-ink pt-4 text-small">
              <p className="font-semibold">{t('print_contact')}</p>
              <p>
                {CONTACT.email} · WhatsApp {CONTACT.whatsappDisplay}
              </p>
              <p>{t('print_online', { url: canonical })}</p>
            </div>
          </Container>
        </article>
      </ViewTransition>

      {hood && <HoodOpener id={HOOD_ID} />}
      {screens.lightbox.length > 0 && (
        <Lightbox
          shots={screens.lightbox.map((s) => ({ src: s.src, width: s.W, height: s.H, alt: s.alt, caption: s.caption }))}
          labels={{
            dialog: t('screenshots'),
            close: t('gallery_close'),
            prev: t('gallery_prev'),
            next: t('gallery_next'),
            counter: t.raw('gallery_counter') as string,
            hintKeys: t('gallery_hint'),
            hintTouch: t('gallery_hint_touch'),
          }}
        />
      )}
    </>
  );
}
