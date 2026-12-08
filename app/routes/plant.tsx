import { Bird, ChevronRight, CircleAlert, Droplet, Flower2, Info, Leaf, RotateCw, Sun } from 'lucide-react';
import { data, Link } from 'react-router';
import { ContactButtons } from '~/components/ContactLinks';
import { MobileActionBar } from '~/components/MobileActionBar';
import { PlantPhoto } from '~/components/PlantPhoto';
import { StockBadge } from '~/components/StockBadge';
import { Container, Skeleton, TextLink, cardClass, linkClass } from '~/components/ui';
import { business, mapsUrl } from '~/config/business';
import { useLivePlants } from '~/hooks/useLivePlants';
import { formatTime, weekdayName } from '~/lib/hours';
import {
  CONTAINER_LABELS,
  PLANT_TYPE_LABELS,
  SUN_LABELS,
  WATER_LABELS,
  fetchPlantBySlug,
  formatPrice,
  stockNote,
  withoutLiveFields,
  type LivePlant,
  type StaticPlant,
} from '~/lib/plants';
import { seo } from '~/lib/seo';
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

export function meta({ loaderData, params }: Route.MetaArgs) {
  if (!loaderData) return seo({ title: 'Plant not found', path: `/plants/${params.slug}`, noindex: true });
  const p = loaderData.plant;
  const description =
    p.description?.slice(0, 155) ??
    `${p.common_name}${p.scientific_name ? ` (${p.scientific_name})` : ''}, a California native plant from ${business.name} in Fremont, CA. Most plants $3–$9.`;
  return seo({ title: p.common_name, path: `/plants/${p.slug}`, description });
}

/** Facts are hidden while the plant needs review; the view returns them as null. */
function isReviewed(p: StaticPlant): boolean {
  return p.scientific_name != null || p.plant_type != null || p.sun != null || p.water != null;
}

export default function Plant({ loaderData }: Route.ComponentProps) {
  const { plant } = loaderData;
  const reviewed = isReviewed(plant);
  const hours = business.hours.map((h) => weekdayName(h.isoWeekday)).join(' and ');
  const { opens, closes } = business.hours[0];

  return (
    <>
      <Container className="py-8">
        <nav aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center gap-1 text-sm">
            <li>
              <TextLink to="/plants" className="inline-flex min-h-11 items-center">
                Plants
              </TextLink>
            </li>
            <li aria-hidden="true">
              <ChevronRight className="size-4 text-soil-muted" />
            </li>
            <li aria-current="page" className="text-soil-muted">
              {plant.common_name}
            </li>
          </ol>
        </nav>

        <div className="mt-4 grid gap-8 md:grid-cols-2 md:gap-12">
          <PlantPhoto plant={plant} variant="hero" className="rounded-[2rem]" />

          <div>
            <h1 className="font-serif text-4xl leading-tight font-semibold text-balance">{plant.common_name}</h1>
            {plant.scientific_name && <p className="mt-1 text-xl text-soil-muted italic">{plant.scientific_name}</p>}

            <LivePriceBox slug={plant.slug} container={plant.container} />

            {reviewed ? (
              <PlantFacts plant={plant} />
            ) : (
              <p className="mt-6 flex gap-3 rounded-2xl border border-dashed p-4 text-soil-muted">
                <Info aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
                We’re confirming growing details for this plant. Ask us at the nursery.
              </p>
            )}

            {plant.description && (
              <div className="mt-6 max-w-prose space-y-4">
                {plant.description.split(/\n{2,}/).map((para) => (
                  <p key={para}>{para}</p>
                ))}
              </div>
            )}

            <div className={`${cardClass} mt-8 p-5`}>
              <h2 className="font-serif text-lg font-semibold">Pick it up at the nursery</h2>
              <p className="mt-1">
                Open {hours}, {formatTime(opens)}–{formatTime(closes)}.{' '}
                <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className={linkClass}>
                  Directions
                </a>{' '}
                ·{' '}
                <a href={`tel:${business.phone.e164}`} className={linkClass}>
                  Call {business.phone.display}
                </a>
              </p>
            </div>
          </div>
        </div>
      </Container>
      <MobileActionBar />
    </>
  );
}

function PlantFacts({ plant }: { plant: StaticPlant }) {
  const facts = [
    plant.plant_type && { icon: Leaf, term: 'Type', value: PLANT_TYPE_LABELS[plant.plant_type] },
    plant.sun?.length && { icon: Sun, term: 'Sun', value: plant.sun.map((s) => SUN_LABELS[s]).join(', ') },
    plant.water && { icon: Droplet, term: 'Water', value: WATER_LABELS[plant.water] },
  ].filter(Boolean) as { icon: typeof Leaf; term: string; value: string }[];

  const wildlife = [
    plant.attracts_pollinators && { icon: Flower2, label: 'Attracts pollinators' },
    plant.attracts_birds && { icon: Bird, label: 'Attracts birds' },
  ].filter(Boolean) as { icon: typeof Leaf; label: string }[];

  return (
    <>
      {facts.length > 0 && (
        <dl className="mt-6 grid gap-3 sm:grid-cols-3">
          {facts.map((f) => (
            <div key={f.term} className="flex items-start gap-3 rounded-2xl bg-cream-deep p-3">
              <f.icon aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-sage-deep" />
              <div>
                <dt className="text-sm text-soil-muted">{f.term}</dt>
                <dd className="font-semibold">{f.value}</dd>
              </div>
            </div>
          ))}
        </dl>
      )}
      {(wildlife.length > 0 || plant.wildlife_notes) && (
        <div className="mt-6">
          <h2 className="font-serif text-lg font-semibold">Wildlife</h2>
          {wildlife.length > 0 && (
            <ul className="mt-2 flex flex-wrap gap-2">
              {wildlife.map((w) => (
                <li key={w.label} className="inline-flex items-center gap-2 rounded-full border-2 border-sage-deep px-3 py-1 text-sm font-semibold text-sage-deep">
                  <w.icon aria-hidden="true" className="size-4" />
                  {w.label}
                </li>
              ))}
            </ul>
          )}
          {plant.wildlife_notes && <p className="mt-2 max-w-prose">{plant.wildlife_notes}</p>}
        </div>
      )}
    </>
  );
}

/**
 * Live price and stock from plant_catalog. Loading: same-height placeholder.
 * Failure or 8 s timeout: "Ask us for pricing" with call/email and Try again.
 */
function LivePriceBox({ slug, container }: { slug: string; container: StaticPlant['container'] }) {
  const { state, retry } = useLivePlants(slug);
  const containerLabel = container ? CONTAINER_LABELS[container] : null;

  return (
    <section aria-label="Price and availability" aria-busy={state.status === 'loading'} className="mt-6 min-h-24 rounded-3xl border bg-white p-5">
      {state.status === 'loading' && (
        <div role="status">
          <span className="sr-only">Loading price</span>
          <Skeleton className="h-8 w-24" />
          <Skeleton className="mt-3 h-5 w-48" />
        </div>
      )}

      {state.status === 'error' && (
        <div role="alert">
          <p className="flex items-center gap-2 text-xl font-semibold">
            <CircleAlert aria-hidden="true" className="size-5 shrink-0" />
            Ask us for pricing
          </p>
          <p className="mt-1 text-soil-muted">We couldn’t load the current price and stock. Most plants are {business.priceRange}.</p>
          <ContactButtons className="mt-4" />
          <button type="button" onClick={retry} className="mt-3 inline-flex min-h-11 cursor-pointer items-center gap-2 font-semibold text-sage-deep underline underline-offset-4">
            <RotateCw aria-hidden="true" className="size-4" />
            Try again
          </button>
        </div>
      )}

      {state.status === 'ready' && <LivePriceDetails row={state.bySlug.get(slug)} containerLabel={containerLabel} />}
    </section>
  );
}

function LivePriceDetails({
  row,
  containerLabel,
}: {
  row: LivePlant | undefined;
  containerLabel: string | null;
}) {
  // Unpublished since this page was built.
  if (!row) {
    return (
      <p>
        <span className="font-semibold">This plant isn’t currently listed.</span>{' '}
        <TextLink to="/plants">Browse the plants we have now</TextLink>.
      </p>
    );
  }

  const note = stockNote(row);
  return (
    <div>
      {row.price_cents != null ? (
        <p className="flex flex-wrap items-baseline gap-x-2">
          <span className="font-serif text-3xl font-semibold tabular-nums">{formatPrice(row.price_cents)}</span>
          {containerLabel && <span className="text-soil-muted">each, {containerLabel}</span>}
        </p>
      ) : (
        <p className="text-lg">
          <span className="font-semibold">Price confirmed at the nursery</span>
          <span className="text-soil-muted"> · most plants {business.priceRange}</span>
        </p>
      )}
      {row.price_cents == null && containerLabel && <p className="mt-1 text-soil-muted">{containerLabel}</p>}
      {note && (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <StockBadge note={note} size="md" />
          {note.kind === 'out' && (
            <Link to="/contact#subscribe" className={linkClass}>
              Get inventory updates
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
