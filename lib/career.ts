/**
 * Career record for the home page (DESIGN-SPEC §5.6), read from
 * messages/<locale>.json → cv.experience. Each entry's `meta` starts with its
 * dates ("Dec 2021 – May 2025 · South Jakarta · hybrid"); the English entry is
 * the one parsed, because its month names are fixed.
 */
import { formatTimeframe } from './project';

export interface CvEntry {
  role: string;
  org: string;
  meta: string;
}

export interface CareerRole {
  org: string;
  role: string;
  place: string;
  /** YYYY-MM */
  start: string;
  /** YYYY-MM, or "ongoing" */
  end: string;
  /** First month after the bar ends (YYYY-MM): end + 1, or next month while ongoing. */
  barTo: string;
  current: boolean;
  /** "Jun 2025 – present" / "Jun 2025 – sekarang" */
  when: string;
}

const MONTHS: Record<string, number> = {
  Jan: 1, Feb: 2, Mar: 3, Apr: 4, May: 5, Jun: 6, Jul: 7, Aug: 8, Sep: 9, Oct: 10, Nov: 11, Dec: 12,
};
/** Segments of `meta` that describe the job, not the place. */
const NOT_PLACE = /directorate|direktorat|civil service|jabatan/i;

const ym = (y: number, m: number) => `${y}-${String(m).padStart(2, '0')}`;

export function monthIndex(value: string): number {
  const [y, m] = value.split('-').map(Number);
  return y * 12 + (m - 1);
}

function nextMonth(value: string): string {
  const i = monthIndex(value) + 1;
  return ym(Math.floor(i / 12), (i % 12) + 1);
}

function parseRange(meta: string): { start: string; end: string } {
  const first = meta.split(' · ')[0].trim();
  const m = /^([A-Z][a-z]{2}) (\d{4}) – (?:(present)|([A-Z][a-z]{2}) (\d{4}))$/.exec(first);
  if (!m || !MONTHS[m[1]] || (m[4] && !MONTHS[m[4]])) {
    throw new Error(`cv.experience meta "${meta}": expected "Mon YYYY – Mon YYYY" or "Mon YYYY – present" before the first " · "`);
  }
  const start = ym(Number(m[2]), MONTHS[m[1]]);
  return { start, end: m[3] ? 'ongoing' : ym(Number(m[5]), MONTHS[m[4]]) };
}

export function careerRoles(en: CvEntry[], local: CvEntry[], locale: string, now = new Date()): CareerRole[] {
  const thisMonth = ym(now.getFullYear(), now.getMonth() + 1);
  return en.map((entry, i) => {
    const { start, end } = parseRange(entry.meta);
    const l = local[i] ?? entry;
    const place = l.meta
      .split(' · ')
      .slice(1)
      .filter((s) => !NOT_PLACE.test(s))
      .join(', ');
    return {
      org: l.org.replace(/\s*\(.*\)\s*$/, ''),
      role: l.role,
      place,
      start,
      end,
      barTo: nextMonth(end === 'ongoing' ? thisMonth : end),
      current: end === 'ongoing',
      when: formatTimeframe({ start, end }, locale),
    };
  });
}

/** January of the first year to January after the last month shown. */
export function careerAxis(roles: CareerRole[]): { from: string; to: string } {
  const firstYear = Math.min(...roles.map((r) => Number(r.start.slice(0, 4))));
  const lastYear = Math.max(...roles.map((r) => Number(r.barTo.slice(0, 4)) - (r.barTo.endsWith('-01') ? 1 : 0)));
  return { from: ym(firstYear, 1), to: ym(lastYear + 1, 1) };
}
