import fs from 'fs';
import { ImageResponse } from 'next/og';
import { routing } from '@/i18n/routing';
import { getAllProjectSlugs, getOgHeroPath, getProject, toCardDTO } from '@/lib/content';
import { BRAND } from '@/lib/brand-colors';
import { folioSvg } from '@/lib/folio';

export const dynamic = 'force-static';

// Share images render outside next-intl, so their few words live here, in
// both languages. Keep them identical to cover.label / cover.note in messages.
const COPY = {
  en: {
    government: 'Government system · Otorita IKN',
    lab: 'Independent lab project',
    coverLabel: 'Internal system, Otorita IKN',
    coverNote: 'Screens stay internal',
    byline: 'Andi Fathul Mukminin · andifathulms.github.io',
  },
  id: {
    government: 'Sistem pemerintahan · Otorita IKN',
    lab: 'Proyek lab independen',
    coverLabel: 'Sistem internal, Otorita IKN',
    coverNote: 'Layar tetap internal',
    byline: 'Andi Fathul Mukminin · andifathulms.github.io',
  },
} as const;

/** One PNG per project and locale: /og/<slug>-en.png, /og/<slug>-id.png. */
export function generateStaticParams() {
  return getAllProjectSlugs().flatMap((slug) => routing.locales.map((locale) => ({ file: `${slug}-${locale}.png` })));
}

const W = 504; // plate width; height is 16:9
const H = 284;

/**
 * Four folio brackets around the plate, inside a frame padded by INSET. Each
 * arm is a filled bar, returned as a plain array: next/og dropped bars that
 * came wrapped in a fragment component.
 */
const INSET = 16;
function cropMarks() {
  const arm = 18;
  const t = 2;
  const bars: Record<string, number>[] = [
    { top: 0, left: 0, width: arm, height: t },
    { top: 0, left: 0, width: t, height: arm },
    { top: 0, right: 0, width: arm, height: t },
    { top: 0, right: 0, width: t, height: arm },
    { bottom: 0, left: 0, width: arm, height: t },
    { bottom: 0, left: 0, width: t, height: arm },
    { bottom: 0, right: 0, width: arm, height: t },
    { bottom: 0, right: 0, width: t, height: arm },
  ];
  return bars.map((style, i) => (
    <div key={i} style={{ position: 'absolute', display: 'flex', background: BRAND.ink, ...style }} />
  ));
}

export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const match = /^(.+)-(en|id)\.png$/.exec(file);
  if (!match) return new Response('Not found', { status: 404 });
  const slug = match[1];
  const locale = match[2] as 'en' | 'id';
  const project = getProject(slug, locale);
  if (!project) return new Response('Not found', { status: 404 });

  const copy = COPY[locale];
  const card = toCardDTO(project, locale);
  const mark = project.track === 'government' ? BRAND.gov : BRAND.lab;
  const heroPath = project.hero ? getOgHeroPath(slug) : null;
  const hero = heroPath ? `data:image/jpeg;base64,${fs.readFileSync(heroPath).toString('base64')}` : null;
  const fact = card.coverFact;
  const tagline = project.tagline.length > 150 ? `${project.tagline.slice(0, 147).trimEnd()}…` : project.tagline;
  const pattern = `data:image/svg+xml;base64,${Buffer.from(
    folioSvg({ width: 208, height: 175, tile: 72, slug, color: BRAND.bandText, opacity: 0.14 })
  ).toString('base64')}`;

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', background: BRAND.paper, padding: 64, gap: 40 }}>
        <div style={{ display: 'flex', flexDirection: 'column', width: 496, height: '100%' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 22, color: BRAND.muted }}>
            <div style={{ display: 'flex', width: 12, height: 12, background: mark }} />
            {project.track === 'government' ? copy.government : copy.lab}
          </div>
          <div style={{ display: 'flex', marginTop: 36, fontSize: 64, lineHeight: 1.05, color: BRAND.ink }}>{project.title}</div>
          <div style={{ display: 'flex', marginTop: 24, fontSize: 26, lineHeight: 1.35, color: BRAND.muted }}>{tagline}</div>
          <div style={{ display: 'flex', marginTop: 'auto', fontSize: 20, color: BRAND.subtle }}>{copy.byline}</div>
        </div>

        <div
          style={{
            display: 'flex',
            position: 'relative',
            width: W + 2 * INSET,
            height: H + 2 * INSET,
            padding: INSET,
            alignSelf: 'center',
          }}
        >
          {hero ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={hero} alt="" width={W} height={H} style={{ border: `1px solid ${BRAND.line}` }} />
          ) : (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                position: 'relative',
                width: W,
                height: H,
                background: BRAND.band,
                padding: 28,
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={pattern} alt="" width={208} height={175} style={{ position: 'absolute', top: 0, right: 0 }} />
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 18, color: BRAND.bandMuted }}>
                <div style={{ display: 'flex', width: 10, height: 10, background: mark }} />
                {copy.coverLabel}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', borderTop: `1px solid ${BRAND.lineBand}`, paddingTop: 16 }}>
                {fact && (
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 14 }}>
                    <div style={{ display: 'flex', fontSize: 52, lineHeight: 1, color: BRAND.bandText }}>{fact.value}</div>
                    <div style={{ display: 'flex', fontSize: 20, color: BRAND.bandMuted, maxWidth: 300 }}>{fact.label}</div>
                  </div>
                )}
                <div style={{ display: 'flex', marginTop: 10, fontSize: 17, color: BRAND.bandSubtle }}>{copy.coverNote}</div>
              </div>
            </div>
          )}
          {cropMarks()}
        </div>
      </div>
    ),
    { width: 1200, height: 630 }
  );
}
