import { type RouteConfig, index, route } from '@react-router/dev/routes';

// Public pages (Phase 2). Order and Admin arrive in later phases.
export default [
  index('routes/home.tsx'),
  route('plants', 'routes/plants.tsx'),
  route('plants/:slug', 'routes/plant.tsx'),
  route('visit', 'routes/visit.tsx'),
  route('about', 'routes/about.tsx'),
  route('contact', 'routes/contact.tsx'),
  route('sitemap.xml', 'routes/sitemap.ts'),
  route('*', 'routes/not-found.tsx'),
] satisfies RouteConfig;
