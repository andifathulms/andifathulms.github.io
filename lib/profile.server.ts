/**
 * getProfile(locale): PROFILE facts + the localised copy from messages.
 * Server components only (next-intl/server). Client components get strings
 * as props, or import the facts from lib/profile.ts.
 */
import { getTranslations } from 'next-intl/server';
import { buildCareer, PROFILE, type CareerEntryMessage } from './profile';

export async function getProfile(locale: string) {
  const tp = await getTranslations({ locale, namespace: 'profile' });
  const tc = await getTranslations({ locale, namespace: 'cv' });
  return {
    ...PROFILE,
    headline: tp('headline'),
    location: tp('location'),
    timezoneLabel: tp('timezone'),
    availability: tp('availability'),
    directorate: tp('directorate'),
    career: buildCareer(tc.raw('experience') as CareerEntryMessage[], locale),
    education: tc('education'),
    languages: tc('languages'),
  };
}

export type Profile = Awaited<ReturnType<typeof getProfile>>;
