import { routing } from '@/i18n/routing';
import { getProjectSummaries } from '@/lib/content';
import { toSearchEntry, type SearchEntry } from '@/lib/search-index';

// Written to out/<locale>/search-index.json at build time. The ⌘K palette
// fetches it on first use instead of every page carrying the whole index.
// Order: government systems in /work order, then lab (getProjectSummaries).
export const dynamic = 'force-static';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const index: SearchEntry[] = getProjectSummaries(locale).map(toSearchEntry);
  return Response.json(index);
}
