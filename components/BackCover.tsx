import Image from 'next/image';
import { getTranslations } from 'next-intl/server';
import { getAllProjects } from '@/lib/content';
import { PROFILE } from '@/lib/profile';
import { CONTACT, SOCIALS } from '@/lib/site';
import { cx } from '@/lib/cx';
import BackCoverSwitch from './BackCoverSwitch';
import CopyButton from './CopyButton';
import HoverPrefetchLink from './HoverPrefetchLink';
import LocalTime from './LocalTime';
import LocaleSwitcher from './LocaleSwitcher';
import { Container } from './ui/Container';

// One channel row: label | value | action-or-aside. Below 640px the value
// takes its own line and an aside drops under it ("k btn" / "v btn" / "a a").
const ROW =
  'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 gap-y-1 border-b border-line-band py-3.5 last:border-b-0 sm:min-h-16 sm:grid-cols-[8.5rem_minmax(0,1fr)_auto] sm:py-2';
const DT = 'col-start-1 row-start-1 text-label text-band-subtle';
const DD =
  'col-start-1 row-start-2 font-heading text-[clamp(1.25rem,1.1rem+0.6vw,1.625rem)] leading-tight text-band-text sm:col-start-2 sm:row-start-1';
// min-h-touch: a channel value is the row's link, not a link inside running
// text, so it gets the 44px target too.
const DD_LINK =
  'inline-flex min-h-touch items-center underline decoration-1 decoration-band-text/40 underline-offset-[0.2em] transition-[text-decoration-color] duration-(--dur-hover) hover:decoration-band-text';
const ACTION = 'col-start-2 row-span-2 row-start-1 sm:col-start-3 sm:row-span-1';
const ASIDE = 'col-span-2 row-start-3 text-label font-normal text-band-subtle sm:col-span-1 sm:col-start-3 sm:row-start-1';
const FOOT_LINK =
  'inline-flex min-h-touch min-w-touch items-center justify-center px-2 text-band-text no-underline underline-offset-[0.25em] hover:underline';

/**
 * The back cover: the one ink band, on every page (DESIGN-SPEC §5.13, §6.13).
 * Server component: reads the manifests for the colophon. Rendered once by
 * the locale layout, outside <main>, so it stays the page's contentinfo.
 */
export default async function BackCover({ locale }: { locale: string }) {
  const [t, tc, th, tcs, tn] = await Promise.all([
    getTranslations({ locale, namespace: 'footer' }),
    getTranslations({ locale, namespace: 'contact' }),
    getTranslations({ locale, namespace: 'home' }),
    getTranslations({ locale, namespace: 'case_study' }),
    getTranslations({ locale, namespace: 'nav' }),
  ]);

  const projects = getAllProjects(locale);
  const newest = projects
    .map((p) => p.source?.generated)
    .filter((d): d is string => Boolean(d))
    .sort()
    .at(-1);
  const newestText = newest
    ? new Intl.DateTimeFormat(locale === 'id' ? 'id-ID' : 'en-GB', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
      }).format(new Date(`${newest}T00:00:00Z`))
    : null;
  // Build time is "now" for a static site; the year moves on with each deploy.
  const year = new Date().getFullYear();

  const email = (
    <div key="email" className={ROW}>
      <dt className={DT}>{tc('email_label')}</dt>
      <dd className={cx(DD, '[overflow-wrap:anywhere]')}>
        <a className={DD_LINK} href={`mailto:${CONTACT.email}?subject=${encodeURIComponent(tc('email_subject'))}`}>
          {CONTACT.email}
        </a>
      </dd>
      <dd className={ACTION}>
        <CopyButton
          tone="band"
          value={CONTACT.email}
          copyLabel={tc('copy')}
          copiedLabel={tc('copied')}
          announcement={tc('copied_announcement')}
          failedLabel={tc('copy_failed')}
        />
      </dd>
    </div>
  );
  const whatsapp = (
    <div key="whatsapp" className={ROW}>
      <dt className={DT}>{tc('whatsapp_label')}</dt>
      <dd className={DD}>
        <a
          className={cx(DD_LINK, 'whitespace-nowrap')}
          href={`https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent(tc('whatsapp_message'))}`}
        >
          {CONTACT.whatsappDisplay}
        </a>
      </dd>
      <dd className={ASIDE}>{tc('wa_aside')}</dd>
    </div>
  );
  const cv = (
    <div key="cv" className={ROW}>
      <dt className={DT}>{tn('cv')}</dt>
      <dd className={DD}>
        <HoverPrefetchLink href="/cv" className={DD_LINK}>
          {tc('cv_view')}
        </HoverPrefetchLink>
      </dd>
      <dd className={ASIDE}>
        <a href={CONTACT.cvPdf} className="inline-flex min-h-touch items-center text-band-muted underline-offset-[0.2em] hover:underline">
          {tc('cv_pdf')}
        </a>
      </dd>
    </div>
  );
  // Indonesian readers reach for WhatsApp first.
  const channels = locale === 'id' ? [whatsapp, email, cv] : [email, whatsapp, cv];

  const body = (title: string, sub: string, compact: boolean) => (
    <div className={compact ? 'col-span-12 lg:col-span-9' : 'col-span-12 sm:col-span-8 sm:col-start-5'}>
      <h2 className="max-w-[18ch] font-heading text-part text-band-text">{title}</h2>
      <p className="mt-4.5 max-w-[36rem] text-lead">{sub}</p>
      <p className="mt-3 text-small text-band-subtle">
        {tc.rich('reply_line', { clock: () => <LocalTime locale={locale} /> })}
      </p>
      <dl className="mt-8 border-t border-line-band">{channels}</dl>
    </div>
  );

  const main = (title: string, sub: string, compact: boolean) => (
    <div className="grid grid-cols-12 items-start gap-x-col-gap gap-y-6 pb-[clamp(2.5rem,2rem+2vw,3.5rem)] pt-[clamp(3.5rem,2.4rem+4.4vw,6rem)]">
      {!compact && (
        <figure className="col-span-6 sm:col-span-4 lg:col-span-3">
          <div className="relative aspect-[4/5] overflow-hidden bg-band-raised">
            <Image
              src={PROFILE.portrait}
              alt={t('portrait_alt')}
              width={941}
              height={941}
              loading="lazy"
              className="absolute inset-0 h-full w-full origin-[52%_14%] scale-160 object-cover object-[50%_0%]"
            />
          </div>
          <figcaption className="mt-3 text-label font-normal text-band-subtle">{t('portrait_caption')}</figcaption>
        </figure>
      )}
      {body(title, sub, compact)}
    </div>
  );

  const colophon = (
    <div className="grid grid-cols-12 items-start gap-x-col-gap border-t border-line-band py-8">
      <h3 className="col-span-12 text-label text-band-subtle lg:col-span-3">{t('colophon_title')}</h3>
      <p className="col-span-12 mt-3 font-heading text-lead text-band-muted lg:col-span-6 lg:col-start-5 lg:mt-0">
        {th('process.note')}
      </p>
      <p className="col-span-12 mt-3 text-label font-normal text-band-subtle lg:col-span-8 lg:col-start-5">
        {newestText
          ? t('colophon_facts', { count: projects.length, date: newestText })
          : t('colophon_facts_nodate', { count: projects.length })}
      </p>
    </div>
  );

  const pages = [
    { href: '/work', label: tn('work') },
    { href: '/lab', label: tn('lab') },
    { href: '/about', label: tn('about') },
    { href: '/cv', label: tn('cv') },
    { href: '/contact', label: tn('contact') },
  ];
  const foot = (
    <div className="flex flex-wrap items-center gap-x-8 gap-y-1 border-t border-line-band pb-6 pt-4 text-small">
      <nav aria-label={t('links_title')} className="-ml-2 flex flex-wrap">
        {pages.map(({ href, label }) => (
          <HoverPrefetchLink key={href} href={href} className={FOOT_LINK}>
            {label}
          </HoverPrefetchLink>
        ))}
      </nav>
      <nav aria-label={t('social_title')} className="flex flex-wrap">
        {SOCIALS.filter((s) => s.icon !== 'email').map(({ href, label }) => (
          <a key={href} href={href} rel="noopener" className={FOOT_LINK}>
            {label}
          </a>
        ))}
      </nav>
      <span aria-hidden="true" className="flex-1 max-sm:hidden" />
      <LocaleSwitcher variant="full" tone="band" />
      <small className="text-label font-normal text-band-subtle">{t('copyright', { year })}</small>
      <a href="#top" className={FOOT_LINK}>
        {t('back_top')}
      </a>
    </div>
  );

  return (
    <BackCoverSwitch
      variants={{
        home: (
          <Container>
            {main(th('cta.title'), th('cta.subtitle'), false)}
            {colophon}
            {foot}
          </Container>
        ),
        work: (
          <Container>
            {main(tcs('cta_title'), tcs('cta_body'), true)}
            {foot}
          </Container>
        ),
        page: (
          <Container>
            {main(th('cta.title'), th('cta.subtitle'), true)}
            {foot}
          </Container>
        ),
        minimal: <Container>{foot}</Container>,
      }}
    />
  );
}
