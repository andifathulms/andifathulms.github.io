import createNextIntlPlugin from 'next-intl/plugin';
import type { NextConfig } from 'next';

const withNextIntl = createNextIntlPlugin('./i18n/request.ts');

// Static export only for production builds — dev server needs the proxy for locale routing
const nextConfig: NextConfig = {
  ...(process.env.NODE_ENV === 'production' && { output: 'export' }),
  trailingSlash: true,
  // Lets a project's screenshot morph from its card into the case study
  // header (<ViewTransition name="shot-…">). Browsers without the View
  // Transitions API navigate as before.
  experimental: {
    viewTransition: true,
    // app/global-not-found.tsx becomes out/404.html, which GitHub Pages
    // serves for every unknown URL.
    globalNotFound: true,
  },
  images: {
    unoptimized: true,
  },
};

export default withNextIntl(nextConfig);
