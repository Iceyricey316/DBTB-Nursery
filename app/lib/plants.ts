import { getSupabase } from './supabase';

export type PlantType = 'wildflower_annual' | 'perennial' | 'grass_sedge' | 'shrub' | 'tree' | 'vine' | 'bulb';

/** A row of the public plant_catalog view (unreviewed facts arrive as null). */
export type CatalogPlant = {
  id: string;
  slug: string;
  common_name: string;
  scientific_name: string | null;
  plant_type: PlantType | null;
  sun: ('full' | 'part' | 'shade')[] | null;
  water: 'low' | 'moderate' | 'high' | null;
  attracts_pollinators: boolean | null;
  attracts_birds: boolean | null;
  wildlife_notes: string | null;
  price_cents: number | null;
  container: 'deepot' | 'conetainer' | 'other' | null;
  stock_count: number | null;
  in_stock: boolean;
  featured: boolean;
  photo_path: string | null;
  photo_alt: string | null;
  description: string | null;
  updated_at: string;
};

/** Fields the site always fetches live, so they're left out of pre-rendered HTML. */
export type LiveFields = 'price_cents' | 'stock_count' | 'in_stock';
export type StaticPlant = Omit<CatalogPlant, LiveFields>;

export function withoutLiveFields({ price_cents, stock_count, in_stock, ...rest }: CatalogPlant): StaticPlant {
  return rest;
}

export async function fetchPlantBySlug(slug: string): Promise<CatalogPlant | null> {
  const { data, error } = await getSupabase().from('plant_catalog').select('*').eq('slug', slug).maybeSingle();
  if (error) throw error;
  return data;
}

const STATIC_COLUMNS =
  'id, slug, common_name, scientific_name, plant_type, sun, water, attracts_pollinators, attracts_birds, wildlife_notes, container, featured, photo_path, photo_alt, description, updated_at';

/** Every published plant, A–Z, without price or stock (used at build time). */
export async function fetchCatalog(): Promise<StaticPlant[]> {
  const { data, error } = await getSupabase()
    .from('plant_catalog')
    .select(STATIC_COLUMNS)
    .order('common_name', { ascending: true });
  if (error) throw error;
  return (data ?? []) as StaticPlant[];
}

export type LivePlant = Pick<CatalogPlant, 'slug' | LiveFields>;

/** Gives up after this long and shows the "Ask us for pricing" fallback. */
export const LIVE_TIMEOUT_MS = 8000;

/**
 * Price and stock, fetched in the browser on every page view so they're never
 * stale (price-only and stock-only edits don't rebuild the site).
 * Pass a slug for one plant, or nothing for the whole catalog.
 */
export async function fetchLiveFields(slug?: string, signal?: AbortSignal): Promise<LivePlant[]> {
  const timeout = AbortSignal.timeout(LIVE_TIMEOUT_MS);
  let query = getSupabase()
    .from('plant_catalog')
    .select('slug, price_cents, stock_count, in_stock')
    .abortSignal(signal ? AbortSignal.any([signal, timeout]) : timeout);
  if (slug) query = query.eq('slug', slug);
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as LivePlant[];
}

export const PLANT_TYPE_LABELS: Record<PlantType, string> = {
  wildflower_annual: 'Annual wildflower',
  perennial: 'Perennial',
  grass_sedge: 'Grass or sedge',
  shrub: 'Shrub',
  tree: 'Tree',
  vine: 'Vine',
  bulb: 'Bulb',
};

export type Sun = NonNullable<CatalogPlant['sun']>[number];
export type Water = NonNullable<CatalogPlant['water']>;

export const SUN_LABELS: Record<Sun, string> = { full: 'Full sun', part: 'Part shade', shade: 'Shade' };
export const WATER_LABELS: Record<Water, string> = { low: 'Low water', moderate: 'Moderate water', high: 'High water' };
export const CONTAINER_LABELS: Record<NonNullable<CatalogPlant['container']>, string> = {
  deepot: 'Deepot',
  conetainer: 'Conetainer',
  other: 'Container',
};

/** "$6", "$6.50" */
export function formatPrice(cents: number): string {
  return cents % 100 === 0 ? `$${cents / 100}` : `$${(cents / 100).toFixed(2)}`;
}

/** Shown only when it's useful; no positive "In stock" badge until the owner confirms stock (D7). */
export const LOW_STOCK_THRESHOLD = 5;

export type StockNote = { kind: 'out' } | { kind: 'low'; count: number } | null;

export function stockNote(live: Pick<CatalogPlant, 'in_stock' | 'stock_count'>): StockNote {
  if (!live.in_stock) return { kind: 'out' };
  if (live.stock_count != null && live.stock_count > 0 && live.stock_count <= LOW_STOCK_THRESHOLD) {
    return { kind: 'low', count: live.stock_count };
  }
  return null;
}
