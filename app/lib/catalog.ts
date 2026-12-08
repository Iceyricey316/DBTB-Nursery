// Catalog search and filters. Pure functions so they're easy to test.
//
// Filter options come from the plants themselves: plant_catalog returns null
// type/sun/water for plants still needing review, so an option only appears
// once at least one published, reviewed plant has that value (change #7).
import type { LivePlant, PlantType, StaticPlant, Sun, Water } from './plants';

const TYPE_ORDER: PlantType[] = ['wildflower_annual', 'perennial', 'grass_sedge', 'shrub', 'tree', 'vine', 'bulb'];
const SUN_ORDER: Sun[] = ['full', 'part', 'shade'];
const WATER_ORDER: Water[] = ['low', 'moderate', 'high'];

export type CatalogFilters = {
  q: string;
  type: PlantType[];
  sun: Sun[];
  water: Water[];
  inStockOnly: boolean;
};

export type FilterOptions = { type: PlantType[]; sun: Sun[]; water: Water[] };

export function filterOptions(plants: readonly StaticPlant[]): FilterOptions {
  const types = new Set<PlantType>();
  const suns = new Set<Sun>();
  const waters = new Set<Water>();
  for (const p of plants) {
    if (p.plant_type) types.add(p.plant_type);
    p.sun?.forEach((s) => suns.add(s));
    if (p.water) waters.add(p.water);
  }
  return {
    type: TYPE_ORDER.filter((t) => types.has(t)),
    sun: SUN_ORDER.filter((s) => suns.has(s)),
    water: WATER_ORDER.filter((w) => waters.has(w)),
  };
}

/** Reads ?q=&type=&sun=&water=&stock=in, ignoring values that aren't offered. */
export function parseFilters(params: URLSearchParams, options: FilterOptions): CatalogFilters {
  const pick = <T extends string>(key: string, allowed: readonly T[]) =>
    params.getAll(key).filter((v): v is T => (allowed as readonly string[]).includes(v));
  return {
    q: (params.get('q') ?? '').slice(0, 100),
    type: pick('type', options.type),
    sun: pick('sun', options.sun),
    water: pick('water', options.water),
    inStockOnly: params.get('stock') === 'in',
  };
}

export function filtersToParams(f: CatalogFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (f.q.trim()) params.set('q', f.q.trim());
  f.type.forEach((v) => params.append('type', v));
  f.sun.forEach((v) => params.append('sun', v));
  f.water.forEach((v) => params.append('water', v));
  if (f.inStockOnly) params.set('stock', 'in');
  return params;
}

export function activeFilterCount(f: CatalogFilters): number {
  return f.type.length + f.sun.length + f.water.length + (f.inStockOnly ? 1 : 0);
}

/** Lowercase, no accents or punctuation: "Hooker’s fairy-bells" -> "hookers fairy bells" */
export function normalizeForSearch(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/['’‘"“”]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function applyFilters(
  plants: readonly StaticPlant[],
  f: CatalogFilters,
  live: ReadonlyMap<string, LivePlant> | null,
): StaticPlant[] {
  const words = normalizeForSearch(f.q).split(' ').filter(Boolean);
  return plants.filter((p) => {
    if (words.length) {
      const haystack = normalizeForSearch(`${p.common_name} ${p.scientific_name ?? ''}`);
      if (!words.every((w) => haystack.includes(w))) return false;
    }
    if (f.type.length && !(p.plant_type && f.type.includes(p.plant_type))) return false;
    if (f.sun.length && !p.sun?.some((s) => f.sun.includes(s))) return false;
    if (f.water.length && !(p.water && f.water.includes(p.water))) return false;
    // Until live stock has loaded, keep everything rather than guess.
    if (f.inStockOnly && live && live.get(p.slug)?.in_stock === false) return false;
    return true;
  });
}

/** First letter for the A–Z bar; names starting with a digit or symbol go under "#". */
export function letterOf(name: string): string {
  const first = normalizeForSearch(name).charAt(0).toUpperCase();
  return first >= 'A' && first <= 'Z' ? first : '#';
}

export function groupByLetter(plants: readonly StaticPlant[]): { letter: string; plants: StaticPlant[] }[] {
  const groups = new Map<string, StaticPlant[]>();
  for (const p of plants) {
    const letter = letterOf(p.common_name);
    groups.set(letter, [...(groups.get(letter) ?? []), p]);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => (a === '#' ? 1 : b === '#' ? -1 : a.localeCompare(b)))
    .map(([letter, plants]) => ({ letter, plants }));
}
