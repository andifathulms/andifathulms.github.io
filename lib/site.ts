import { PROFILE } from './profile';

// Canonical site URL — user GitHub Pages site (no basePath).
export const SITE_URL = 'https://andifathulms.github.io';

export const SITE_NAME = 'AFM Studio';

// Contact channels, social links and the JSON-LD person are views of
// lib/profile.ts, so a changed number or address is edited in one place.
export const CONTACT = {
  email: PROFILE.email,
  whatsapp: PROFILE.whatsapp,
  whatsappDisplay: PROFILE.whatsappDisplay,
  linkedin: PROFILE.linkedin,
  github: PROFILE.github,
  cvPdf: PROFILE.cvPdf,
};

export const SOCIALS = [
  { label: 'LinkedIn', href: PROFILE.linkedin, icon: 'linkedin' },
  { label: 'GitHub', href: PROFILE.github, icon: 'github' },
  { label: 'TikTok', href: PROFILE.tiktok, icon: 'tiktok' },
  { label: 'Email', href: `mailto:${PROFILE.email}`, icon: 'email' },
] as const;

export const PERSON = {
  name: PROFILE.name,
  jobTitle: PROFILE.jobTitle,
  worksFor: PROFILE.employer.legalName,
  email: PROFILE.email,
  sameAs: [PROFILE.github, PROFILE.linkedin, PROFILE.tiktok],
};

/**
 * Per-route metadata. Every page must call this: a page that inherits the
 * layout's `alternates` silently claims the *home page* as its canonical, and
 * a page that omits `openGraph` shares the home page's share card. Both were
 * happening on /work, /about and /contact in both locales.
 *
 * `path` is the locale-relative route ('' for home, '/work', '/work/aksara').
 * Title and description must be the same strings the page renders — passing
 * hand-written copy here is how metadata drifts from the page.
 */
export function routeMetadata({
  locale,
  path,
  title,
  description,
  image,
  type = 'website',
}: {
  locale: string;
  path: string;
  title: string;
  description: string;
  image?: string;
  type?: 'website' | 'article';
}) {
  const url = (l: string) => `${SITE_URL}/${l}${path}`.replace(/\/?$/, '/');
  // Default share card per locale, drawn from the manifests by
  // app/[locale]/og.png/route.tsx; case studies pass their own.
  const ogImage = image ?? `/${locale}/og.png`;

  return {
    title,
    description,
    alternates: {
      canonical: url(locale),
      languages: {
        en: url('en'),
        id: url('id'),
        'x-default': url('en'),
      },
    },
    openGraph: {
      type,
      siteName: SITE_NAME,
      title: `${title} — ${SITE_NAME}`,
      description,
      url: url(locale),
      locale: locale === 'id' ? 'id_ID' : 'en_US',
      images: [{ url: ogImage, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: 'summary_large_image' as const,
      title: `${title} — ${SITE_NAME}`,
      description,
      images: [ogImage],
    },
  };
}
