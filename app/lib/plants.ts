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
