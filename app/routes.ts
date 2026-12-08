import { type RouteConfig, index, route } from '@react-router/dev/routes';

// Phase 1: just enough routes to prove the pre-render pipeline.
// Catalog, Visit, About, Contact, Order and Admin arrive in later phases.
export default [
  index('routes/home.tsx'),
  route('plants/:slug', 'routes/plant.tsx'),
  route('*', 'routes/not-found.tsx'),
] satisfies RouteConfig;
