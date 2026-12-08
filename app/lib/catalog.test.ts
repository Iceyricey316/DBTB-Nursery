import { describe, expect, it } from 'vitest';
import { applyFilters, filterOptions, filtersToParams, groupByLetter, parseFilters } from './catalog';
import { stockNote, type LivePlant, type StaticPlant } from './plants';

const plant = (slug: string, common_name: string, extra: Partial<StaticPlant> = {}): StaticPlant => ({
  id: slug,
  slug,
  common_name,
  scientific_name: null,
  plant_type: null,
  sun: null,
  water: null,
  attracts_pollinators: null,
  attracts_birds: null,
  wildlife_notes: null,
  container: null,
  featured: false,
  photo_path: null,
  photo_alt: null,
  description: null,
  updated_at: '2026-12-07T00:00:00Z',
  ...extra,
});

// Unreviewed plants come back from plant_catalog with null facts.
const unreviewed = [plant('toyon', 'Toyon'), plant('hookers-fairy-bells', 'Hooker’s fairy bells'), plant('blue-oak', 'Blue oak')];
const reviewed = plant('black-sage', 'Black sage', {
  scientific_name: 'Salvia mellifera',
  plant_type: 'shrub',
  sun: ['full', 'part'],
  water: 'low',
});

describe('filterOptions', () => {
  it('offers no type, sun or water options while every plant is unreviewed', () => {
    expect(filterOptions(unreviewed)).toEqual({ type: [], sun: [], water: [] });
  });

  it('offers only values that a reviewed plant has, in a fixed order', () => {
    expect(filterOptions([...unreviewed, reviewed])).toEqual({ type: ['shrub'], sun: ['full', 'part'], water: ['low'] });
  });
});

describe('parseFilters', () => {
  it('ignores filter values that are not offered', () => {
    const f = parseFilters(new URLSearchParams('q=sage&type=tree&type=shrub&sun=shade&stock=in'), filterOptions([reviewed]));
    expect(f).toEqual({ q: 'sage', type: ['shrub'], sun: [], water: [], inStockOnly: true });
  });

  it('round-trips through the URL', () => {
    const f = { q: 'oak', type: ['shrub' as const], sun: [], water: ['low' as const], inStockOnly: false };
    expect(filtersToParams(f).toString()).toBe('q=oak&type=shrub&water=low');
  });
});

describe('applyFilters', () => {
  const none = { q: '', type: [], sun: [], water: [], inStockOnly: false };

  it('searches common names ignoring case, accents and apostrophes', () => {
    expect(applyFilters(unreviewed, { ...none, q: 'HOOKERS' }, null).map((p) => p.slug)).toEqual(['hookers-fairy-bells']);
    expect(applyFilters(unreviewed, { ...none, q: 'fairy hooker' }, null).map((p) => p.slug)).toEqual(['hookers-fairy-bells']);
  });

  it('searches the scientific name once a plant is reviewed', () => {
    expect(applyFilters([...unreviewed, reviewed], { ...none, q: 'salvia' }, null).map((p) => p.slug)).toEqual(['black-sage']);
  });

  it('keeps every plant for "in stock only" until live stock loads, then drops out-of-stock ones', () => {
    const f = { ...none, inStockOnly: true };
    expect(applyFilters(unreviewed, f, null)).toHaveLength(3);
    const live = new Map<string, LivePlant>([
      ['blue-oak', { slug: 'blue-oak', in_stock: false, stock_count: 0, price_cents: null }],
    ]);
    expect(applyFilters(unreviewed, f, live).map((p) => p.slug)).toEqual(['toyon', 'hookers-fairy-bells']);
  });
});

describe('groupByLetter', () => {
  it('groups A–Z with symbols last', () => {
    const groups = groupByLetter([plant('b', 'Blue oak'), plant('a', '“Rudy” iris'), plant('t', 'Toyon'), plant('n', '3-leaf')]);
    expect(groups.map((g) => g.letter)).toEqual(['B', 'R', 'T', '#']);
  });
});

describe('stockNote (no positive "In stock" badge yet)', () => {
  it('shows only out-of-stock and low-stock notes', () => {
    expect(stockNote({ in_stock: true, stock_count: null })).toBeNull();
    expect(stockNote({ in_stock: true, stock_count: 12 })).toBeNull();
    expect(stockNote({ in_stock: true, stock_count: 5 })).toEqual({ kind: 'low', count: 5 });
    expect(stockNote({ in_stock: false, stock_count: 3 })).toEqual({ kind: 'out' });
  });
});
