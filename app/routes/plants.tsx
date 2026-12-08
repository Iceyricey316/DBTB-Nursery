import { CircleAlert, RotateCw, Search, SlidersHorizontal, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { PlantCard } from '~/components/PlantCard';
import { Container, linkClass } from '~/components/ui';
import { business } from '~/config/business';
import { useHydrated } from '~/hooks/useHydrated';
import { useLivePlants } from '~/hooks/useLivePlants';
import {
  activeFilterCount,
  applyFilters,
  filterOptions,
  filtersToParams,
  groupByLetter,
  parseFilters,
  type CatalogFilters,
  type FilterOptions,
} from '~/lib/catalog';
import { PLANT_TYPE_LABELS, SUN_LABELS, WATER_LABELS, fetchCatalog } from '~/lib/plants';
import { seo } from '~/lib/seo';
import type { Route } from './+types/plants';

// Build time: every published plant without price/stock, plus the filter
// options reviewed plants make available (none while all are unreviewed).
export async function loader() {
  const plants = await fetchCatalog();
  return { plants, options: filterOptions(plants) };
}

export function meta({ loaderData }: Route.MetaArgs) {
  const count = loaderData?.plants.length;
  return seo({
    title: 'Plants',
    path: '/plants',
    description: `Browse ${count ? `all ${count}` : 'our'} California native plants grown in Fremont: wildflowers, perennials, grasses, shrubs and trees. Most $3–$9.`,
  });
}

const ALPHABET = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ', '#'];
const EMPTY: CatalogFilters = { q: '', type: [], sun: [], water: [], inStockOnly: false };

export default function Plants({ loaderData }: Route.ComponentProps) {
  const { plants, options } = loaderData;
  const hydrated = useHydrated();
  const [params, setParams] = useSearchParams();
  const { state: live, retry } = useLivePlants();

  // The pre-rendered HTML shows every plant; the URL's filters apply once the
  // page is running in the browser, so the first render matches the HTML.
  const query = params.toString();
  const filters = useMemo(
    () => (hydrated ? parseFilters(new URLSearchParams(query), options) : EMPTY),
    [hydrated, query, options],
  );
  const liveMap = live.status === 'ready' ? live.bySlug : null;
  const results = useMemo(() => applyFilters(plants, filters, liveMap), [plants, filters, liveMap]);
  const groups = useMemo(() => groupByLetter(results), [results]);
  const lettersWithPlants = new Set(groups.map((g) => g.letter));

  // "In stock only" appears once at least one plant is actually out of stock.
  const anyOutOfStock = liveMap ? [...liveMap.values()].some((p) => !p.in_stock) : false;
  const hasFacetFilters = options.type.length + options.sun.length + options.water.length > 0;
  const showFilters = hasFacetFilters || anyOutOfStock;

  const update = (next: CatalogFilters) => setParams(filtersToParams(next), { replace: true, preventScrollReset: true });
  const narrowed = filters.q.trim() !== '' || activeFilterCount(filters) > 0;

  return (
    <Container className="py-10">
      <header className="max-w-3xl">
        <h1 className="font-serif text-4xl font-semibold">Plants</h1>
        <p className="mt-3 text-lg text-soil-muted">
          {plants.length} California natives grown in Fremont. Most plants are {business.priceRange} in Deepots and
          Conetainers.
        </p>
      </header>

      <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-start lg:gap-8">
        {showFilters && (
          <FilterPanel options={options} filters={filters} onChange={update} showStock={anyOutOfStock} />
        )}

        <div className="min-w-0 flex-1">
          <SearchBox value={filters.q} disabled={!hydrated} onChange={(q) => update({ ...filters, q })} />

          <ActiveChips filters={filters} onChange={update} />

          {live.status === 'error' && (
            <div role="alert" className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl bg-cream-deep p-4">
              <CircleAlert aria-hidden="true" className="size-5 shrink-0 text-soil" />
              <p className="flex-1">
                Prices and stock couldn’t load. <span className="font-semibold">Ask us for pricing:</span>{' '}
                <a href={`tel:${business.phone.e164}`} className={linkClass}>
                  {business.phone.display}
                </a>{' '}
                or{' '}
                <a href={`mailto:${business.email}`} className={linkClass}>
                  email
                </a>
                .
              </p>
              <button type="button" onClick={retry} className="inline-flex min-h-11 cursor-pointer items-center gap-2 font-semibold text-sage-deep underline underline-offset-4">
                <RotateCw aria-hidden="true" className="size-4" />
                Try again
              </button>
            </div>
          )}

          <JumpBar letters={lettersWithPlants} />

          <p aria-live="polite" className="mt-4 text-sm text-soil-muted">
            {narrowed ? `${results.length} of ${plants.length} plants` : `${plants.length} plants, A to Z`}
          </p>

          {results.length === 0 ? (
            <NoResults query={filters.q} onClear={() => update(EMPTY)} />
          ) : (
            <div className="mt-2 space-y-10">
              {groups.map((g) => (
                <section key={g.letter} aria-labelledby={`letter-${g.letter}`}>
                  <h2
                    id={`letter-${g.letter}`}
                    className="mb-4 border-b pb-1 font-serif text-2xl font-semibold text-sage-deep"
                  >
                    {g.letter === '#' ? '0–9' : g.letter}
                  </h2>
                  <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
                    {g.plants.map((p) => (
                      <li key={p.id}>
                        <PlantCard plant={p} live={live} />
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </div>
      </div>
    </Container>
  );
}

function SearchBox({ value, disabled, onChange }: { value: string; disabled: boolean; onChange: (q: string) => void }) {
  // Local state keeps typing smooth; the URL updates after a short pause.
  const [text, setText] = useState(value);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => setText(value), [value]);
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <form role="search" onSubmit={(e) => e.preventDefault()} className="relative">
      <label htmlFor="plant-search" className="sr-only">
        Search plants
      </label>
      <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-soil-muted" />
      <input
        id="plant-search"
        type="search"
        placeholder="Search plants, e.g. sage"
        autoComplete="off"
        enterKeyHint="search"
        maxLength={100}
        value={text}
        disabled={disabled}
        onChange={(e) => {
          const q = e.target.value;
          setText(q);
          clearTimeout(timer.current);
          timer.current = setTimeout(() => onChange(q), 200);
        }}
        className="block min-h-12 w-full rounded-full border-2 border-border-strong bg-white pr-12 pl-12 text-base placeholder:text-soil-muted"
      />
      {text && (
        <button
          type="button"
          onClick={() => {
            clearTimeout(timer.current);
            setText('');
            onChange('');
          }}
          className="absolute top-1/2 right-1 flex size-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-soil-muted hover:text-soil"
        >
          <X aria-hidden="true" className="size-5" />
          <span className="sr-only">Clear search</span>
        </button>
      )}
    </form>
  );
}

/** Sticky A–Z bar; letters with no plants (after filtering) are shown but not links. */
function JumpBar({ letters }: { letters: Set<string> }) {
  return (
    <nav aria-label="Jump to letter" className="sticky top-0 z-30 -mx-4 mt-4 bg-cream/95 px-4 py-2 backdrop-blur-sm sm:mx-0 sm:px-0">
      <ul className="flex flex-wrap gap-0.5">
        {ALPHABET.map((l) => (
          <li key={l}>
            {letters.has(l) ? (
              <a
                href={`#letter-${l}`}
                className="flex size-9 items-center justify-center rounded-full text-sm font-semibold text-sage-deep hover:bg-cream-deep sm:size-10"
              >
                <span className="sr-only">Plants starting with </span>
                {l === '#' ? '0–9' : l}
              </a>
            ) : (
              <span aria-hidden="true" className="flex size-9 items-center justify-center text-sm text-border-strong sm:size-10">
                {l === '#' ? '' : l}
              </span>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}

function NoResults({ query, onClear }: { query: string; onClear: () => void }) {
  return (
    <div className="mt-6 rounded-3xl border bg-white p-8 text-center">
      <p className="font-serif text-xl font-semibold">{query ? `No plants match “${query}”` : 'No plants match these filters'}</p>
      <p className="mx-auto mt-2 max-w-prose text-soil-muted">
        Try another spelling or a shorter word, like “sage” instead of “black sage”. We may also have it at the nursery
        without it being listed yet: call{' '}
        <a href={`tel:${business.phone.e164}`} className={linkClass}>
          {business.phone.display}
        </a>{' '}
        and ask.
      </p>
      <button type="button" onClick={onClear} className="btn-primary mt-6 cursor-pointer">
        Show all plants
      </button>
    </div>
  );
}

type FilterPanelProps = {
  options: FilterOptions;
  filters: CatalogFilters;
  onChange: (f: CatalogFilters) => void;
  showStock: boolean;
};

/** Sidebar on desktop; a collapsible panel on phones. Only offered values are shown. */
function FilterPanel({ options, filters, onChange, showStock }: FilterPanelProps) {
  const count = activeFilterCount(filters);
  const toggle = <K extends 'type' | 'sun' | 'water'>(key: K, value: CatalogFilters[K][number]) => {
    const list = filters[key] as string[];
    const next = list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
    onChange({ ...filters, [key]: next });
  };

  const groups = [
    { key: 'type' as const, legend: 'Plant type', values: options.type, labels: PLANT_TYPE_LABELS as Record<string, string> },
    { key: 'sun' as const, legend: 'Sun', values: options.sun, labels: SUN_LABELS as Record<string, string> },
    { key: 'water' as const, legend: 'Water', values: options.water, labels: WATER_LABELS as Record<string, string> },
  ].filter((g) => g.values.length > 0);

  const body = (
    <div className="space-y-6">
      {groups.map((g) => (
        <fieldset key={g.key}>
          <legend className="mb-1 font-semibold">{g.legend}</legend>
          {g.values.map((v) => (
            <label key={v} className="flex min-h-11 cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                checked={(filters[g.key] as string[]).includes(v)}
                onChange={() => toggle(g.key, v as never)}
                className="size-5 accent-sage-deep"
              />
              {g.labels[v]}
            </label>
          ))}
        </fieldset>
      ))}
      {showStock && (
        <fieldset>
          <legend className="mb-1 font-semibold">Availability</legend>
          <label className="flex min-h-11 cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              checked={filters.inStockOnly}
              onChange={() => onChange({ ...filters, inStockOnly: !filters.inStockOnly })}
              className="size-5 accent-sage-deep"
            />
            Hide out-of-stock plants
          </label>
        </fieldset>
      )}
    </div>
  );

  return (
    <>
      <details className="rounded-2xl border bg-white lg:hidden">
        <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-4 font-semibold">
          <SlidersHorizontal aria-hidden="true" className="size-5" />
          Filters{count > 0 && ` (${count})`}
        </summary>
        <div className="border-t px-4 py-4">{body}</div>
      </details>
      <aside aria-label="Filters" className="hidden w-60 shrink-0 rounded-3xl border bg-white p-5 lg:block">
        <h2 className="mb-4 flex items-center gap-2 font-serif text-lg font-semibold">
          <SlidersHorizontal aria-hidden="true" className="size-5" />
          Filters
        </h2>
        {body}
      </aside>
    </>
  );
}

function ActiveChips({ filters, onChange }: { filters: CatalogFilters; onChange: (f: CatalogFilters) => void }) {
  const chips = [
    ...filters.type.map((v) => ({ label: PLANT_TYPE_LABELS[v], remove: () => onChange({ ...filters, type: filters.type.filter((x) => x !== v) }) })),
    ...filters.sun.map((v) => ({ label: SUN_LABELS[v], remove: () => onChange({ ...filters, sun: filters.sun.filter((x) => x !== v) }) })),
    ...filters.water.map((v) => ({ label: WATER_LABELS[v], remove: () => onChange({ ...filters, water: filters.water.filter((x) => x !== v) }) })),
    ...(filters.inStockOnly ? [{ label: 'Hiding out of stock', remove: () => onChange({ ...filters, inStockOnly: false }) }] : []),
  ];
  if (chips.length === 0) return null;
  return (
    <ul aria-label="Active filters" className="mt-3 flex flex-wrap gap-2">
      {chips.map((c) => (
        <li key={c.label}>
          <button
            type="button"
            onClick={c.remove}
            className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border-2 border-sage-deep bg-white pr-3 pl-4 text-sm font-semibold text-sage-deep hover:bg-cream-deep"
          >
            {c.label}
            <X aria-hidden="true" className="size-4" />
            <span className="sr-only">(remove filter)</span>
          </button>
        </li>
      ))}
      <li>
        <button
          type="button"
          onClick={() => onChange({ ...filters, type: [], sun: [], water: [], inStockOnly: false })}
          className="inline-flex min-h-11 cursor-pointer items-center px-2 text-sm font-semibold text-sage-deep underline underline-offset-4"
        >
          Clear all
        </button>
      </li>
    </ul>
  );
}
