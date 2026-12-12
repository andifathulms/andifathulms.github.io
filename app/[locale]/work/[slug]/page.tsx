import { notFound } from 'next/navigation';
import { ViewTransition, type ReactNode } from 'react';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { Metadata } from 'next';
import Image from 'next/image';
import { MDXRemote } from 'next-mdx-remote/rsc';
import { Link } from '@/i18n/navigation';
import {
  getAllProjectSlugs,
  getProjectMeta,
  getProjectContent,
  getAdjacentProjects,
  extractHeadings,
  readingTimeMinutes,
  slugify,
  splitUnderTheHood,
  toCardDTO,
} from '@/lib/content';
import { routing } from '@/i18n/routing';
import { CONTACT, routeMetadata } from '@/lib/site';
import AtAGlance from '@/components/AtAGlance';
import PrintButton from '@/components/PrintButton';
import TrackMark from '@/components/TrackMark';
import MetricsStrip from '@/components/MetricsStrip';
import ReadingProgress from '@/components/ReadingProgress';
import CaseStudyToc from '@/components/CaseStudyToc';
import TechStackChips from '@/components/TechStackChips';
import ScreenshotGallery from '@/components/ScreenshotGallery';
import PrivateCover from '@/components/PrivateCover';
import { serifItalic } from './fonts';

// Flatten heading children to a string so the anchor id matches the TOC slug.
function nodeText(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(nodeText).join('');
  if (node && typeof node === 'object' && 'props' in node) {
    return nodeText((node as { props: { children?: ReactNode } }).props.children);
  }
  return '';
}

const mdxComponents = {
  h2: ({ children }: { children?: ReactNode }) => (
    <h2 id={slugify(nodeText(children))}>{children}</h2>
  ),
  h3: ({ children }: { children?: ReactNode }) => (
    <h3 id={slugify(nodeText(children))}>{children}</h3>
  ),
};

export function generateStaticParams() {
  const slugs = getAllProjectSlugs();
  return routing.locales.flatMap((locale) =>
    slugs.map((slug) => ({ locale, slug }))
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { slug, locale } = await params;
  const project = getProjectMeta(slug, locale);
  if (!project) return {};

  // The image is a root-relative path; metadataBase (set in the locale layout)
  // resolves it to an absolute URL for social cards.
  //
  // This used to build `alternates` and `openGraph` by hand, and because those
  // objects replace rather than merge, every case study lost the layout's
  // hreflang languages and og:locale — 70 pages with no link between their
  // English and Indonesian versions.
  return routeMetadata({
    locale,
    path: `/work/${slug}`,
    title: project.title,
    description: project.tagline,
    // Per-project share card, generated at build time by app/og/[file]/route.tsx.
    image: `/og/${slug}-${locale}.png`,
    type: 'article',
  });
}

export default async function CaseStudyPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { slug, locale } = await params;
  setRequestLocale(locale);

  const project = getProjectMeta(slug, locale);
  if (!project) notFound();

  const content = getProjectContent(slug, locale) ?? getProjectContent(slug, 'en');
  if (!content) notFound();
  const { main, hood } = splitUnderTheHood(content);

  const t = await getTranslations({ locale, namespace: 'case_study' });
  const ta = await getTranslations({ locale, namespace: 'a11y' });
  const tw = await getTranslations({ locale, namespace: 'work' });
  const tn = await getTranslations({ locale, namespace: 'nav' });
  const { prev, next } = getAdjacentProjects(slug, locale);
  const screenshots = project.gallery;
  const track = project.track;
  const HOOD_ID = 'under-the-hood';
  const toc = [
    ...extractHeadings(main),
    ...(hood ? [{ level: 2 as const, text: t('under_the_hood'), slug: HOOD_ID }] : []),
  ];
  // Reading time covers what everyone reads; the collapsed section is extra.
  const readingMinutes = readingTimeMinutes(main);
  const indexHref = track === 'government' ? '/work' : '/lab';
  const heroSrc = project.hero;

  return (
    <article className={`${serifItalic.variable} pt-page-top pb-8`}>
      <ReadingProgress />
      <div className="mx-auto max-w-page px-gutter">
        {/* Title block. The old banner put the screenshot behind an 80% navy
            scrim, which hid the one thing that proves the work exists; the
            screenshot now sits in full view beside the at-a-glance panel. */}
        <nav aria-label="Breadcrumb" className="mb-6 flex items-center justify-between gap-4 text-sm">
          <Link
            href={indexHref}
            className="group inline-flex min-h-touch items-center gap-2 text-muted transition-colors hover:text-ink"
          >
            <span aria-hidden="true" className="transition-transform group-hover:-translate-x-0.5">←</span>
            <TrackMark track={track} />
            {track === 'government' ? tn('work') : tn('lab')}
            {project.problemShape && (
              <span className="text-subtle">/ {tw(`type_${project.problemShape}`)}</span>
            )}
          </Link>
          {/* Print sits here, out of the way: it's for the reader who forwards
              a case study, not a call to action. */}
          <span className="flex items-center gap-4">
            <span className="font-mono text-xs text-subtle">{t('min_read', { min: readingMinutes })}</span>
            <PrintButton label={ta('print')} variant="quiet" />
          </span>
        </nav>

        <header className="mb-10 max-w-4xl">
          <h1 className="mb-4 flex items-center gap-4 font-heading text-h1 font-normal tracking-[-0.025em] text-ink">
            {project.icon ? (
              <Image
                src={project.icon}
                alt=""
                aria-hidden="true"
                width={56}
                height={56}
                className="h-12 w-12 flex-shrink-0 rounded-xl border border-line object-cover md:h-14 md:w-14"
              />
            ) : (
              // No product mark of its own: a monogram tile (DESIGN-SPEC §9.3).
              <span
                aria-hidden="true"
                className="grid size-12 text-[1.5rem] md:size-14 shrink-0 place-items-center bg-band font-heading font-normal leading-none text-band-text"
              >
                {Array.from(project.title.trim())[0]?.toUpperCase()}
              </span>
            )}
            {project.title}
          </h1>
          <p className="max-w-3xl text-lead text-muted">{project.tagline}</p>
        </header>

        <div className="mb-6 grid items-start gap-6 lg:grid-cols-[1.35fr_1fr]">
          <ViewTransition name={`shot-${project.slug}`} share="morph" default="none">
            {heroSrc ? (
              <div className="relative aspect-[16/10] overflow-hidden rounded-media border border-line-strong bg-deck">
                <Image
                  src={heroSrc}
                  alt={t('screenshots')}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 660px"
                  className="object-cover object-top"
                />
              </div>
            ) : (
              <PrivateCover
                project={toCardDTO(project, locale)}
                size="lg"
                instance="hero"
                walkthrough={
                  project.release === 'private' ||
                  project.release === 'unreleased' ||
                  (project.release === 'internal' && !project.liveUrl)
                    ? {
                        href: `mailto:${CONTACT.email}?subject=${encodeURIComponent(
                          t('walkthrough_subject', { title: project.title })
                        )}`,
                        label: t('walkthrough'),
                      }
                    : undefined
                }
              />
            )}
          </ViewTransition>
          <AtAGlance project={project} />
        </div>

        {project.metrics && project.metrics.length > 0 && (
          <div className="mb-16">
            <MetricsStrip metrics={project.metrics} label={t('results_label')} />
          </div>
        )}

        {/* Collapsed table of contents below the desktop breakpoint — the
            sticky sidebar version disappears entirely under lg:, leaving a
            multi-heading read with zero wayfinding on exactly the viewport
            most likely to receive this page (forwarded via the print/share
            action above). No scroll-spy needed here: it's a one-time jump
            list, not a persistent sidebar. */}
        {toc.length > 1 && (
          <details className="lg:hidden mb-8 border border-control rounded px-4 py-3">
            <summary className="font-mono text-meta text-ink uppercase tracking-wider cursor-pointer rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
              {t('on_this_page')}
            </summary>
            <ul className="mt-3 border-l border-line">
              {toc.map((item) => (
                <li key={item.slug}>
                  <a
                    href={`#${item.slug}`}
                    className={`-ml-px block border-l border-transparent py-1 text-sm text-muted hover:text-ink transition-colors ${
                      item.level === 3 ? 'pl-6' : 'pl-3'
                    }`}
                  >
                    {item.text}
                  </a>
                </li>
              ))}
            </ul>
          </details>
        )}

        {/* Body + sticky table of contents */}
        <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_15rem] lg:gap-12">
          <div className="max-w-prose">
            <div className="prose-case-study">
              <MDXRemote source={main} components={mdxComponents} />
            </div>

            {/* Technical detail for engineers, collapsed so the case study
                reads in three minutes for everyone else (VOICE.md rule 6). */}
            {hood && (
              <details id={HOOD_ID} className="group mt-14 scroll-mt-24 rounded-media border border-line bg-deck">
                <summary className="flex min-h-touch cursor-pointer list-none items-center justify-between gap-4 rounded-media px-5 py-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink [&::-webkit-details-marker]:hidden">
                  <span>
                    <span className="block font-heading text-h3 text-ink">{t('under_the_hood')}</span>
                    <span className="text-sm text-muted">{t('under_the_hood_hint')}</span>
                  </span>
                  <span
                    aria-hidden="true"
                    className="text-xl text-ink transition-transform group-open:rotate-45 motion-reduce:transition-none"
                  >
                    +
                  </span>
                </summary>
                <div className="prose-case-study border-t border-line px-5 pb-2 pt-5 text-[0.9375rem]">
                  <MDXRemote source={hood} components={mdxComponents} />
                </div>
              </details>
            )}
          </div>
          {toc.length > 1 && (
            <aside className="hidden lg:block">
              <div className="sticky top-24">
                <CaseStudyToc items={toc} label={t('on_this_page')} />
              </div>
            </aside>
          )}
        </div>

        {/* Screenshots gallery */}
        {screenshots.length > 0 && (
          <ScreenshotGallery screenshots={screenshots} label={t('screenshots')} />
        )}

        {/* Full tech stack */}
        <div className="border-t border-line mt-16 pt-8">
          <p className="mb-3 font-mono text-xs uppercase tracking-widest text-subtle">
            {t('stack')}
          </p>
          <TechStackChips stack={project.techStack} maxVisible={20} size="md" linked />
        </div>

        {/* Conversion CTA — for a recruiter as much as a client. */}
        <section className="mt-16 flex flex-col items-start gap-6 rounded-media border border-line bg-deck p-8 sm:p-10 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="mb-2 font-heading text-h2 font-normal text-ink">{t('cta_title')}</h2>
            <p className="text-muted">{t('cta_body')}</p>
          </div>
          <div className="flex flex-shrink-0 flex-wrap gap-3">
            <Link
              href="/contact"
              className="inline-flex min-h-touch items-center rounded-control bg-gold px-5 py-3 text-sm font-medium text-navy transition-colors hover:bg-gold/90"
            >
              {t('cta_button')}
            </Link>
            <a
              href={CONTACT.cvPdf}
              download
              className="inline-flex min-h-touch items-center gap-2 rounded-control border border-control px-5 py-3 text-sm font-medium text-ink transition-colors hover:border-ink"
            >
              {t('cta_cv')}
              <span aria-hidden="true">↓</span>
            </a>
          </div>
        </section>

        {/* Next / prev navigation */}
        {(prev || next) && (
          <nav className="border-t border-line mt-16 pt-10 flex justify-between gap-8">
            {prev ? (
              <Link
                href={`/work/${prev.slug}`}
                className="group flex flex-col gap-1 max-w-xs"
              >
                <span className="font-mono text-meta text-subtle">{t('prev_project')}</span>
                <span className="font-heading text-lead text-ink group-hover:text-ink transition-colors inline-flex items-center gap-2">
                  <span className="transition-transform group-hover:-translate-x-0.5">←</span>
                  {prev.icon ? (
                    <Image
                      src={prev.icon}
                      alt=""
                      aria-hidden="true"
                      width={24}
                      height={24}
                      className="h-6 w-6 rounded-lg border border-control object-cover"
                    />
                  ) : (
                    // No product mark of its own: a monogram tile (DESIGN-SPEC §9.3).
                    <span
                      aria-hidden="true"
                      className="grid size-6 text-[0.875rem] shrink-0 place-items-center bg-band font-heading font-normal leading-none text-band-text"
                    >
                      {Array.from(prev.title.trim())[0]?.toUpperCase()}
                    </span>
                  )}
                  {prev.title}
                </span>
              </Link>
            ) : (
              <div />
            )}
            {next && (
              <Link
                href={`/work/${next.slug}`}
                className="group flex flex-col gap-1 max-w-xs text-right ml-auto"
              >
                <span className="font-mono text-meta text-subtle">{t('next_project')}</span>
                <span className="font-heading text-lead text-ink group-hover:text-ink transition-colors inline-flex items-center gap-2 justify-end">
                  {next.icon ? (
                    <Image
                      src={next.icon}
                      alt=""
                      aria-hidden="true"
                      width={24}
                      height={24}
                      className="h-6 w-6 rounded-lg border border-control object-cover"
                    />
                  ) : (
                    // No product mark of its own: a monogram tile (DESIGN-SPEC §9.3).
                    <span
                      aria-hidden="true"
                      className="grid size-6 text-[0.875rem] shrink-0 place-items-center bg-band font-heading font-normal leading-none text-band-text"
                    >
                      {Array.from(next.title.trim())[0]?.toUpperCase()}
                    </span>
                  )}
                  {next.title}
                  <span className="transition-transform group-hover:translate-x-0.5">→</span>
                </span>
              </Link>
            )}
          </nav>
        )}
      </div>
    </article>
  );
}
