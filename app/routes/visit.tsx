import { Info, MapPin, Navigation, ShoppingBasket } from 'lucide-react';
import { HoursCard } from '~/components/HoursCard';
import { MapEmbed } from '~/components/MapEmbed';
import { MobileActionBar } from '~/components/MobileActionBar';
import { Container, btnSecondary, cardClass, linkClass } from '~/components/ui';
import { appleMapsUrl, business, fullAddress, mapsUrl, site } from '~/config/business';
import { localBusinessJsonLd, seo } from '~/lib/seo';
import type { Route } from './+types/visit';

export function meta({}: Route.MetaArgs) {
  return seo({
    title: 'Visit',
    path: '/visit',
    description: `Visit ${business.name} at ${fullAddress}. Open Thursdays and Saturdays, 10 AM–4 PM. Directions, hours and closures.`,
    jsonLd: localBusinessJsonLd(),
  });
}

export default function Visit() {
  return (
    <>
      <Container className="py-10">
        <h1 className="font-serif text-4xl font-semibold">Visit the nursery</h1>
        <p className="mt-3 max-w-prose text-lg text-soil-muted">
          We’re open two days a week in Fremont. Check upcoming closures before you head out.
        </p>

        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <section aria-labelledby="where-heading" className={`${cardClass} p-6`}>
            <h2 id="where-heading" className="font-serif text-xl font-semibold">
              Where
            </h2>
            <address className="mt-3 flex gap-2 text-lg not-italic">
              <MapPin aria-hidden="true" className="mt-1 size-5 shrink-0 text-sage-deep" />
              <span>
                {business.address.street}
                <br />
                {business.address.city}, {business.address.region} {business.address.postalCode}
              </span>
            </address>
            <div className="mt-5 flex flex-wrap gap-3">
              <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="btn-primary">
                <Navigation aria-hidden="true" className="size-4" />
                Google Maps
              </a>
              <a href={appleMapsUrl} target="_blank" rel="noopener noreferrer" className={btnSecondary}>
                Apple Maps
              </a>
            </div>
          </section>

          <section aria-labelledby="hours-heading" className={`${cardClass} p-6`}>
            <HoursCard headingId="hours-heading" />
          </section>
        </div>

        <section aria-label="Map" className="mt-6">
          <MapEmbed />
        </section>

        <section aria-labelledby="tips-heading" className="mt-10">
          <h2 id="tips-heading" className="font-serif text-2xl font-semibold">
            Before you come
          </h2>
          {site.visitNotes.length > 0 ? (
            <dl className="mt-4 grid gap-4 md:grid-cols-2">
              {site.visitNotes.map((n) => (
                <div key={n.title} className={`${cardClass} p-5`}>
                  <dt className="font-semibold">{n.title}</dt>
                  <dd className="mt-1">{n.text}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="mt-3 flex max-w-prose gap-3">
              <Info aria-hidden="true" className="mt-1 size-5 shrink-0 text-sage-deep" />
              <span>
                Questions about parking, access or payment? Call{' '}
                <a href={`tel:${business.phone.e164}`} className={linkClass}>
                  {business.phone.display}
                </a>{' '}
                or{' '}
                <a href={`mailto:${business.email}`} className={linkClass}>
                  email us
                </a>
                .
              </span>
            </p>
          )}
          <p className="mt-4 max-w-prose">
            Bring back your empty pots and mason jars for a discount on your next visit.
          </p>
        </section>

        <section aria-labelledby="pickup-heading" className="mt-10 rounded-3xl bg-cream-deep p-6">
          <h2 id="pickup-heading" className="flex items-center gap-2 font-serif text-xl font-semibold">
            <ShoppingBasket aria-hidden="true" className="size-5 text-sage-deep" />
            Picking up a larger order?
          </h2>
          <p className="mt-2 max-w-prose">
            Online pickup requests are coming soon. For now, email or call ahead with your list and we’ll have it ready.
          </p>
        </section>
      </Container>
      <MobileActionBar />
    </>
  );
}
