import type { CardDTO, StatusKey, Track } from './project';

/**
 * One row of /<locale>/search-index.json (app/[locale]/search-index.json/route.ts),
 * fetched by the ⌘K palette on first use. Keep it small: about 57 rows.
 */
export interface SearchEntry {
  slug: string;
  title: string;
  tagline: string;
  track: Track;
  /** Lower-cased title, tagline, stack, skills, tags: for matching only. */
  terms: string;
  year: string;
  /** dto.status.key */
  status: StatusKey;
  /** dto.status.label: already localised (the file is per locale), statusNote first. */
  statusLabel: string;
  /** Position in showcase.selected, or null. */
  selectedRank: number | null;
  icon: string | null;
}

export function toSearchEntry(p: CardDTO): SearchEntry {
  return {
    slug: p.slug,
    title: p.title,
    tagline: p.tagline,
    track: p.track,
    terms: p.terms,
    year: p.year,
    status: p.status.key,
    statusLabel: p.status.label,
    selectedRank: p.selectedRank,
    icon: p.icon,
  };
}
