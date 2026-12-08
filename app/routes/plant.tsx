import { data } from 'react-router';
import { business } from '~/config/business';
import { fetchPlantBySlug, withoutLiveFields } from '~/lib/plants';
import type { Route } from './+types/plant';

// Runs at build time for pre-rendered plant pages. Price and stock are left out
// so the static HTML never goes stale; the page fetches them live.
export async function loader({ params }: Route.LoaderArgs) {
  const plant = await fetchPlantBySlug(params.slug);
  if (!plant) throw data(null, { status: 404 });
  return { plant: withoutLiveFields(plant) };
}

// Runs in the browser for client-side navigation and for plants added since
// the last build (served by the SPA fallback).
export async function clientLoader({ params }: Route.ClientLoaderArgs) {
  const plant = await fetchPlantBySlug(params.slug);
  if (!plant) throw data(null, { status: 404 });
  return { plant: withoutLiveFields(plant) };
}

export function meta({ loaderData }: Route.MetaArgs) {
  if (!loaderData) return [{ title: `Plant not found | ${business.name}` }];
  return [{ title: `${loaderData.plant.common_name} | ${business.name}` }];
}

// Placeholder until Phase 2 builds the real plant page.
export default function Plant({ loaderData }: Route.ComponentProps) {
  return (
    <>
      <h1>{loaderData.plant.common_name}</h1>
    </>
  );
}
