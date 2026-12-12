import type { Metadata, Viewport } from 'next';
import { mono, sans, serif, serifFallback } from '../fonts';
import IntroGate from '@/components/IntroGate';
import { INTRO_SCRIPT } from '@/lib/intro';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations, setRequestLocale } from 'next-intl/server';
import { hasLocale } from 'next-intl';
import { notFound } from 'next/navigation';
import { routing } from '@/i18n/routing';
import { CONTACT, PERSON, SITE_NAME, SITE_URL } from '@/lib/site';
import { getAllProjectSlugs, getTrackProjects } from '@/lib/content';
import Header from '@/components/Header';
import BackCover from '@/components/BackCover';
import Analytics from '@/components/Analytics';
import '../globals.css';

export const viewport: Viewport = {
  themeColor: '#F3F3F0',
  colorScheme: 'light',
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const description =
    locale === 'id'
      ? 'Portofolio Andi Fathul Mukminin, fullstack developer yang membangun sistem pemerintahan untuk ibu kota baru Indonesia di Otorita IKN.'
      : "Portfolio of Andi Fathul Mukminin, a fullstack developer building government systems for Indonesia's new capital at Otorita IKN.";

  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: SITE_NAME,
      template: `%s — ${SITE_NAME}`,
    },
    description,
    applicationName: SITE_NAME,
    authors: [{ name: 'Andi Fathul Mukminin' }],
    creator: 'Andi Fathul Mukminin',
    // No alternates or openGraph here on purpose. Metadata objects merge by
    // field, so anything set at the layout level is inherited verbatim by every
    // child that doesn't override it — which is how /work, /about and /contact
    // all came to declare the home page as their canonical. Each page calls
    // routeMetadata() instead.
  };
}

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);
  // Only the namespaces client components actually read. The provider
  // serialises whatever it's given into every page's HTML, so passing the
  // whole catalogue shipped the home, about and contact copy — plus every
  // case study string — to the browser on routes that never render them.
  // Server components don't read from here; they call getTranslations().
  //
  // If a *client* component starts using a new namespace, add it here or it
  // will throw MISSING_MESSAGE at runtime. Current readers:
  //   nav, a11y   Header, LocaleSwitcher      (every page)
  //   work        LabBrowser                  (/lab)
  //   case_study  none since 06 (case-study client parts get strings as props)
  //   palette     CommandPalette              (every page)
  //   cover       PrivateCover (inside lab cards)
  //   lab         LabBrowser                  (/lab)
  const CLIENT_NAMESPACES = ['nav', 'a11y', 'work', 'case_study', 'palette', 'cover', 'lab'] as const;
  const allMessages = await getMessages();
  const messages = Object.fromEntries(
    CLIENT_NAMESPACES.filter((ns) => ns in allMessages).map((ns) => [ns, allMessages[ns]])
  );
  const t = await getTranslations({ locale, namespace: 'a11y' });
  // Strings the header's client parts need from server-only namespaces.
  const tc = await getTranslations({ locale, namespace: 'contact' });
  const th = await getTranslations({ locale, namespace: 'home' });
  const contactLinks = {
    mailto: `mailto:${CONTACT.email}?subject=${encodeURIComponent(tc('email_subject'))}`,
    whatsapp: `https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent(tc('whatsapp_message'))}`,
  };

  // The search palette's index: just enough to match and label a result.
  // The palette fetches /<locale>/search-index.json on first use. The header
  // needs only the count (palette placeholder) and which case studies are
  // government systems (nav marking).
  const projectCount = getAllProjectSlugs().length;
  const govSlugs = getTrackProjects('government').map((p) => p.slug);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: PERSON.name,
    jobTitle: PERSON.jobTitle,
    email: `mailto:${PERSON.email}`,
    url: SITE_URL,
    image: `${SITE_URL}/icon.png`,
    worksFor: { '@type': 'Organization', name: PERSON.worksFor },
    sameAs: PERSON.sameAs,
  };

  return (
    // data-scroll-behavior: Next 16 only switches the CSS smooth scroll off
    // during navigation when this is set, so route changes jump to the top
    // instantly and the card → case-study morph lands where it should.
    <html
      lang={locale}
      data-scroll-behavior="smooth"
      className={`${serif.variable} ${sans.variable} ${mono.variable} ${serifFallback.variable}`}
      // The intro script below sets data-intro before hydration.
      suppressHydrationWarning
    >
      {/* id="top": the back cover's "Back to top" link lands here. */}
      <body id="top">
        {/* Runs before the body paints: if this tab has already seen the
            intro, the folio marks must not replay (DESIGN-SPEC §7.1 rule 4). */}
        <script dangerouslySetInnerHTML={{ __html: INTRO_SCRIPT }} />
        <IntroGate />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <NextIntlClientProvider messages={messages}>
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-control focus:bg-ink focus:px-4 focus:py-3 focus:text-small focus:font-medium focus:text-on-ink"
          >
            {t('skip_to_content')}
          </a>
          <Header
            projectCount={projectCount}
            govSlugs={govSlugs}
            links={contactLinks}
            availability={th('hero.availability')}
          />
          {/* The skip link focuses this. It kept outline-none, so nothing
              confirmed the jump had happened. */}
          <main
            id="main"
            tabIndex={-1}
            className="focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
          >
            {children}
          </main>
          <BackCover locale={locale} />
          <Analytics />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
