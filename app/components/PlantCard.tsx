import { Link } from 'react-router';
import type { LiveState } from '~/hooks/useLivePlants';
import { CONTAINER_LABELS, formatPrice, stockNote, type StaticPlant } from '~/lib/plants';
import { PlantPhoto } from './PlantPhoto';
import { StockBadge } from './StockBadge';
import { Skeleton } from './ui';

/**
 * Catalog card. Unreviewed facts arrive as null and are simply left off.
 * The bottom row is a fixed height so live price/stock never shift the grid;
 * with no price set there's no price line at all (D6).
 */
export function PlantCard({ plant, live, headingLevel = 'h3' }: { plant: StaticPlant; live: LiveState; headingLevel?: 'h2' | 'h3' }) {
  const H = headingLevel;
  const row = live.status === 'ready' ? live.bySlug.get(plant.slug) : undefined;
  const note = row ? stockNote(row) : null;

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-3xl border bg-white transition-colors hover:border-border-strong">
      <PlantPhoto plant={plant} />
      <div className="flex flex-1 flex-col gap-1 p-4">
        <H className="font-serif text-lg leading-snug font-semibold">
          {/* The whole card is clickable via the stretched link. */}
          <Link
            to={`/plants/${plant.slug}`}
            prefetch="intent"
            className="after:absolute after:inset-0 after:rounded-3xl group-hover:text-sage-darker group-hover:underline group-hover:underline-offset-4"
          >
            {plant.common_name}
          </Link>
        </H>
        {plant.scientific_name && <p className="text-sm text-soil-muted italic">{plant.scientific_name}</p>}
        {plant.container && <p className="text-sm text-soil-muted">{CONTAINER_LABELS[plant.container]}</p>}
        <div className="mt-auto flex min-h-7 flex-wrap items-center gap-x-3 gap-y-1 pt-2">
          {live.status === 'loading' && <Skeleton className="h-5 w-16" />}
          {row?.price_cents != null && <span className="font-semibold tabular-nums">{formatPrice(row.price_cents)}</span>}
          <StockBadge note={note} />
        </div>
      </div>
    </article>
  );
}
