import * as si from 'simple-icons';
import type { SimpleIcon } from 'simple-icons';

// Maps display names used in meta.json / about page to simple-icons export keys
const SLUG_MAP: Record<string, keyof typeof si> = {
  'Next.js': 'siNextdotjs',
  'TypeScript': 'siTypescript',
  'React': 'siReact',
  'PostgreSQL': 'siPostgresql',
  'Tailwind CSS': 'siTailwindcss',
  'Node.js': 'siNodedotjs',
  'Python': 'siPython',
  'Docker': 'siDocker',
  'Railway': 'siRailway',
  'Vercel': 'siVercel',
  'Django': 'siDjango',
  'Redis': 'siRedis',
  'Keycloak': 'siKeycloak',
  'MinIO': 'siMinio',
  'Celery': 'siCelery',
  'Figma': 'siFigma',
  'Vitest': 'siVitest',
  'Zod': 'siZod',
  'Vite': 'siVite',
  'FastAPI': 'siFastapi',
  'GitHub Actions': 'siGithubactions',
  'Leaflet': 'siLeaflet',
  'D3': 'siD3',
  // Not the tool's own mark, but the standard it implements or the org that makes it.
  'react-markdown': 'siMarkdown',
  'vite-plugin-pwa': 'siPwa',
  'whatsapp-web.js': 'siWhatsapp',
  'Framer Motion': 'siFramer',
  'TanStack Query': 'siReactquery',
  'React Flow': 'siXyflow',
  'TimescaleDB': 'siTimescale',
  'GLSL': 'siOpengl',
};

/** Names whose automatic match is a different product (Canvas → Canvas LMS). */
const NO_LOGO = new Set(['Canvas']);

/** "GitHub Pages" → "siGithubpages", the simple-icons export naming. */
function autoKey(name: string): string {
  return 'si' + name.toLowerCase().replace(/\+/g, 'plus').replace(/\./g, 'dot').replace(/[^a-z0-9]/g, '').replace(/^./, (c) => c.toUpperCase());
}

interface Props {
  name: string;
  className?: string;
  /** When there is no logo, draw a letter tile the same size so rows stay aligned. */
  fallback?: boolean;
}

export default function StackIcon({ name, className = 'w-5 h-5', fallback = false }: Props) {
  const key = SLUG_MAP[name] ?? autoKey(name);
  const icon = NO_LOGO.has(name) ? undefined : (si as Record<string, SimpleIcon | undefined>)[key];

  if (!icon) {
    if (!fallback) return null;
    return (
      <span
        aria-hidden="true"
        className={`${className} inline-flex items-center justify-center rounded-[3px] border border-current font-sans text-[0.625rem] leading-none font-semibold`}
      >
        {name.replace(/[^A-Za-z0-9]/g, '').charAt(0).toUpperCase()}
      </span>
    );
  }

  return (
    <svg
      role="img"
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
      fill="currentColor"
      className={className}
      aria-label={name}
    >
      <path d={icon.path} />
    </svg>
  );
}
