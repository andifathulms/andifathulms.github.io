import { ImageResponse } from 'next/og';
import { routing } from '@/i18n/routing';
import { getPortfolioStats, getTrackProjects } from '@/lib/content';
import { statusOf } from '@/lib/project';
import { BRAND } from '@/lib/brand-colors';
import { PROFILE } from '@/lib/profile';
import { readFileSync } from 'node:fs';
import path from 'node:path';

// The site's default share image, one per locale: out/<locale>/og.png.
// Pages without their own image (home, /work, /lab, about, contact, CV) point
// here through routeMetadata(); case studies use /og/<slug>-<locale>.png.
// Every number is counted from the manifests at build time, so the card can't
// drift from the site the way the old hand-made public/og.png did.
export const dynamic = 'force-static';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

// Share images render outside next-intl, so their few words live here.
// The claim matches home.hero.headline without the <em>.
const COPY = {
  en: {
    claim: 'I build government systems for Indonesia’s new capital.',
    role: 'Fullstack developer at Otorita IKN',
    government: 'government systems',
    lab: 'independent projects',
    live: (total: number) => `of all ${total} are live`,
    register: 'Government systems',
    byline: 'andifathulms.github.io',
  },
  id: {
    claim: 'Saya membangun sistem pemerintahan untuk ibu kota baru Indonesia.',
    role: 'Fullstack developer di Otorita IKN',
    government: 'sistem pemerintahan',
    lab: 'proyek mandiri',
    live: (total: number) => `dari ${total} sudah live`,
    register: 'Sistem pemerintahan',
    byline: 'andifathulms.github.io',
  },
} as const;

/** Four folio brackets around a box, as filled bars (next/og drops fragments). */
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

// The walasuji lattice along the bottom edge (DESIGN-SPEC §4.4, placement 2).
const WALASUJI = `data:image/svg+xml;base64,${readFileSync(
  path.join(process.cwd(), 'public/images/patterns/walasuji.svg')
).toString('base64')}`;

export async function GET(_req: Request, { params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = raw === 'id' ? 'id' : 'en';
  const copy = COPY[locale];
  const stats = getPortfolioStats();
  const systems = getTrackProjects('government', locale);
  const fmt = new Intl.NumberFormat(locale);

  const figures = [
    { value: fmt.format(stats.government), label: copy.government },
    { value: fmt.format(stats.independent), label: copy.lab },
    { value: fmt.format(stats.live), label: copy.live(stats.total) },
  ];

  return new ImageResponse(
    (
      <div style={{ position: 'relative', width: '100%', height: '100%', display: 'flex', background: BRAND.paper, padding: 64, gap: 48 }}>
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: 28,
            display: 'flex',
            opacity: 0.12,
            backgroundImage: `url(${WALASUJI})`,
            backgroundRepeat: 'repeat',
            backgroundSize: '28px 28px',
          }}
        />
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, height: '100%' }}>
          <div style={{ display: 'flex', fontSize: 22, color: BRAND.muted }}>AFM Studio</div>
          <div style={{ display: 'flex', marginTop: 28, fontSize: 60, lineHeight: 1.05, color: BRAND.ink }}>
            {PROFILE.name}
          </div>
          <div style={{ display: 'flex', marginTop: 20, fontSize: 28, lineHeight: 1.3, color: BRAND.muted }}>
            {copy.claim}
          </div>
          <div style={{ display: 'flex', marginTop: 'auto', gap: 40, borderTop: `1px solid ${BRAND.line}`, paddingTop: 24 }}>
            {figures.map((f) => (
              <div key={f.label} style={{ display: 'flex', flexDirection: 'column', maxWidth: 190 }}>
                <div style={{ display: 'flex', fontSize: 48, lineHeight: 1, color: BRAND.ink }}>{f.value}</div>
                <div style={{ display: 'flex', marginTop: 8, fontSize: 19, lineHeight: 1.3, color: BRAND.muted }}>{f.label}</div>
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', marginTop: 24, fontSize: 18, color: BRAND.subtle }}>
            {copy.role} · {copy.byline}
          </div>
        </div>

        <div style={{ display: 'flex', position: 'relative', width: 400, padding: 16, alignSelf: 'stretch' }}>
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              width: '100%',
              background: BRAND.sheet,
              border: `1px solid ${BRAND.line}`,
              padding: '22px 26px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 18, color: BRAND.muted }}>
              <div style={{ display: 'flex', width: 10, height: 10, background: BRAND.gov }} />
              {copy.register}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', marginTop: 12 }}>
              {systems.map((p) => (
                <div
                  key={p.slug}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                    borderTop: `1px solid ${BRAND.line}`,
                    paddingTop: 6,
                    paddingBottom: 6,
                    fontSize: 18,
                  }}
                >
                  <div style={{ display: 'flex', color: BRAND.ink }}>{p.title}</div>
                  <div style={{ display: 'flex', color: BRAND.subtle, fontSize: 15 }}>{statusOf(p, locale).word}</div>
                </div>
              ))}
            </div>
          </div>
          {cropMarks()}
        </div>
      </div>
    ),
    { width: 1200, height: 630 }
  );
}
