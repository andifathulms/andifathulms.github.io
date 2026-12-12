/**
 * The one source of facts about Fathul: channels, time zone, employer, CV
 * file, school. Pure (no fs, no next-intl), so client components can import
 * it. Localised copy (headline, location, availability, career text) lives in
 * messages; lib/profile.server.ts joins the two for server components.
 * lib/site.ts re-exports CONTACT / SOCIALS / PERSON from here.
 */
import type { CvEntry } from './career';
import { formatTimeframe } from './project';

export const PROFILE = {
  name: 'Andi Fathul Mukminin',
  jobTitle: 'Fullstack Developer',
  employer: {
    name: 'Otorita IKN',
    legalName: 'Otorita IKN (Nusantara Capital Authority)',
    url: 'https://ikn.go.id',
  },
  /** IANA zone for Nusantara, East Kalimantan: WITA, UTC+8. */
  timeZone: 'Asia/Makassar',
  email: 'officialandifathul@gmail.com',
  /** International format, no + or leading 0 (wa.me needs this form). */
  whatsapp: '6281355056456',
  /** How the number is printed. Always rendered with white-space: nowrap. */
  whatsappDisplay: '+62 813-5505-6456',
  linkedin: 'https://linkedin.com/in/andifathulmukminin',
  github: 'https://github.com/andifathulms',
  tiktok: 'https://tiktok.com/@nusantaramapper',
  /** The PDF résumé, served as-is from public/. /cv is the web version. */
  cvPdf: '/CV_Andi_Fathul_Mukminin_Salahuddin.pdf',
  portrait: '/images/about/photo.jpg',
  school: 'Politeknik Negeri Padang',
  knowsLanguage: ['id', 'en'],
  address: { locality: 'Nusantara', region: 'East Kalimantan', country: 'ID' },
} as const;

/**
 * One cv.experience entry as written in messages/{en,id}.json. The shape is
 * defined once, in lib/career.ts (CONTRACTS §5.1): key, role, org, start
 * (YYYY-MM), end (YYYY-MM or "ongoing"), place, mode, unit?, title? (the
 * civil-service title: on the CV, not on About), body, points.
 */
export type CareerEntryMessage = CvEntry;

export interface CareerEntry extends CareerEntryMessage {
  /** "Jun 2025 – present", "Des 2021 – Mei 2025" */
  range: string;
  current: boolean;
  /** Org of another role that overlaps this one, or null. Shown honestly. */
  alongside: string | null;
}

const monthKey = (ym: string) => (ym === 'ongoing' ? '9999-12' : ym.slice(0, 7));

export function buildCareer(raw: CareerEntryMessage[], locale: string): CareerEntry[] {
  return raw.map((r) => {
    const other = raw.find(
      (o) => o.key !== r.key && monthKey(o.start) <= monthKey(r.end) && monthKey(r.start) <= monthKey(o.end)
    );
    return {
      ...r,
      range: formatTimeframe({ start: r.start, end: r.end }, locale),
      current: r.end === 'ongoing',
      alongside: other ? other.org : null,
    };
  });
}

/** Earliest start year across the career, e.g. 2021. */
export function careerStartYear(raw: Pick<CareerEntryMessage, 'start'>[]): number {
  return Math.min(...raw.map((r) => Number(r.start.slice(0, 4))));
}

export function mailtoHref(subject: string, body?: string): string {
  return `mailto:${PROFILE.email}?subject=${encodeURIComponent(subject)}${body ? `&body=${encodeURIComponent(body)}` : ''}`;
}

export function whatsappHref(text: string): string {
  return `https://wa.me/${PROFILE.whatsapp}?text=${encodeURIComponent(text)}`;
}

/** schema.org Person for the layout's JSON-LD. */
export function personJsonLd(siteUrl: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: PROFILE.name,
    jobTitle: PROFILE.jobTitle,
    email: `mailto:${PROFILE.email}`,
    telephone: `+${PROFILE.whatsapp}`,
    url: siteUrl,
    image: `${siteUrl}${PROFILE.portrait}`,
    worksFor: { '@type': 'GovernmentOrganization', name: PROFILE.employer.legalName, url: PROFILE.employer.url },
    address: {
      '@type': 'PostalAddress',
      addressLocality: PROFILE.address.locality,
      addressRegion: PROFILE.address.region,
      addressCountry: PROFILE.address.country,
    },
    alumniOf: { '@type': 'CollegeOrUniversity', name: PROFILE.school },
    knowsLanguage: [...PROFILE.knowsLanguage],
    sameAs: [PROFILE.github, PROFILE.linkedin, PROFILE.tiktok],
  };
}
