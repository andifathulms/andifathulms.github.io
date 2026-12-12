import { routing } from '@/i18n/routing';
import { getProjectSummaries } from '@/lib/content';
import type { PaletteProject } from '@/components/CommandPalette';

// Written to out/<locale>/search-index.json at build time. CommandPalette
// fetches it on first use instead of every page carrying the whole index.
export const dynamic = 'force-static';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const index: PaletteProject[] = getProjectSummaries(locale).map((p) => ({
    slug: p.slug,
    title: p.title,
    tagline: p.tagline,
    track: p.track,
    terms: p.terms,
  }));
  return Response.json(index);
}
