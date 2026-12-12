/**
 * Career record for the home page (DESIGN-SPEC §5.6), read from
 * messages/<locale>.json → cv.experience, the same entries the CV page
 * prints. Dates come from the structured `start`/`end` fields (identical in
 * EN and ID); role, organisation and place come from the page's language.
 * The entry shape is owned by phase 07 (CONTRACTS §5.1).
 */
import { formatTimeframe } from './project';

export interface CvEntry {
  key: string;
  role: string;
  org: string;
  /** YYYY-MM */
  start: string;
  /** YYYY-MM, or "ongoing" */
  end: string;
  place: string;
  mode: string;
  unit?: string;
  /** Civil-service title: shown on the CV, not on About (owner decision). */
  title?: string;
  body: string;
  points: string[];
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

const ym = (y: number, m: number) => `${y}-${String(m).padStart(2, '0')}`;

export function monthIndex(value: string): number {
  const [y, m] = value.split('-').map(Number);
  return y * 12 + (m - 1);
}

function nextMonth(value: string): string {
  const i = monthIndex(value) + 1;
  return ym(Math.floor(i / 12), (i % 12) + 1);
}

export function careerRoles(en: CvEntry[], local: CvEntry[], locale: string, now = new Date()): CareerRole[] {
  const thisMonth = ym(now.getFullYear(), now.getMonth() + 1);
  return en.map((entry, i) => {
    const { start, end } = entry;
    const l = local.find((e) => e.key === entry.key) ?? local[i] ?? entry;
    return {
      org: l.org.replace(/\s*\(.*\)\s*$/, ''),
      role: l.role,
      place: [l.place, l.mode].filter(Boolean).join(', '),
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
