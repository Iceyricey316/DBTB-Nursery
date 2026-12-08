import { ArrowRight, Leaf, MapPin, Megaphone, Phone, Recycle, Sprout, Tag } from 'lucide-react';
import { Link } from 'react-router';
import { BotanicalSprig, OrganicDivider } from '~/components/Botanical';
import { HoursCard } from '~/components/HoursCard';
import { NewsletterForm } from '~/components/NewsletterForm';
import { OpenStatusBadge } from '~/components/OpenStatusBadge';
import { PlantCard } from '~/components/PlantCard';
import { useSiteStatus } from '~/components/SiteStatus';
import { Container, SectionHeading, TextLink, cardClass, linkClass } from '~/components/ui';
import { business, fullAddress, mapsUrl, site } from '~/config/business';
import { useLivePlants } from '~/hooks/useLivePlants';
import { useNow } from '~/hooks/useNow';
import { fetchCatalog, type StaticPlant } from '~/lib/plants';
import { localBusinessJsonLd, seo } from '~/lib/seo';
import { currentAnnouncements } from '~/lib/site';
import type { Route } from './+types/home';

const MAX_FEATURED = 8;

// Build time: the featured plants and the catalog size.
export async function loader() {
  const plants = await fetchCatalog();
  return { featured: pickFeatured(plants), plantCount: plants.length };
}

/** The owner's list from business.ts, else plants marked featured; none = section hidden (D5). */
function pickFeatured(plants: StaticPlant[]): StaticPlant[] {
  if (site.featuredPlantSlugs.length) {
    const bySlug = new Map(plants.map((p) => [p.slug, p]));
    return site.featuredPlantSlugs.flatMap((slug) => bySlug.get(slug) ?? []).slice(0, MAX_FEATURED);
  }
  return plants.filter((p) => p.featured).slice(0, MAX_FEATURED);
}

export function meta({}: Route.MetaArgs) {
  return seo({ path: '/', jsonLd: localBusinessJsonLd() });
}

const HIGHLIGHT_ICONS = { leaf: Leaf, sprout: Sprout, tag: Tag } as const;

export default function Home({ loaderData }: Route.ComponentProps) {
  const { featured, plantCount } = loaderData;
  return (
    <>
      <Hero />
      <Intro />
      {featured.length > 0 && <Featured plants={featured} plantCount={plantCount} />}
      <ThisWeek />
      {site.containerExplainer && <ContainerExplainer />}
      <Perks />
      <Newsletter />
      <VisitCta />
    </>
  );
}

function Hero() {
  const image = site.hero.image;
  return (
    <section aria-labelledby="hero-heading" className="bg-cream-deep">
      <Container className="grid items-center gap-8 py-10 sm:py-14 md:grid-cols-2 md:gap-12">
        <div>
          <h1 id="hero-heading" className="font-serif text-4xl leading-tight font-semibold text-balance sm:text-5xl">
            {site.hero.headline}
          </h1>
          <p className="mt-4 max-w-prose text-lg text-soil-muted">{site.hero.subline}</p>
          <OpenStatusBadge className="mt-6" />
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link to="/plants" className="btn-primary px-6 text-lg">
              Browse plants
              <ArrowRight aria-hidden="true" className="size-5" />
            </Link>
            <TextLink to="/visit" className="inline-flex min-h-11 items-center font-semibold">
              Plan your visit
            </TextLink>
          </div>
        </div>
        {image ? (
          <img
            src={image.src}
            alt={image.alt}
            width={image.width}
            height={image.height}
            fetchPriority="high"
            className="aspect-[4/3] w-full rounded-[2rem] object-cover"
          />
        ) : (
          // Text-only hero until the owner sends a photo.
          <div className="relative hidden aspect-[4/3] overflow-hidden rounded-[2rem] bg-cream md:block" aria-hidden="true">
            <BotanicalSprig className="absolute top-1/2 left-1/2 h-[110%] -translate-x-1/2 -translate-y-1/2 text-sage-deep" />
            <BotanicalSprig className="absolute -bottom-10 -left-6 h-3/4 -rotate-12 text-sage" />
            <BotanicalSprig className="absolute -top-8 -right-4 h-2/3 rotate-[160deg] text-sage" />
          </div>
        )}
      </Container>
      <OrganicDivider fill="fill-cream" />
    </section>
  );
}

function Intro() {
  return (
    <section aria-labelledby="intro-heading">
      <Container className="py-12">
        <h2 id="intro-heading" className="sr-only">
          About the nursery
        </h2>
        <p className="max-w-3xl font-serif text-xl leading-relaxed text-pretty sm:text-2xl">{site.intro}</p>
        <ul className="mt-8 grid gap-4 sm:grid-cols-3">
          {site.highlights.map((h) => {
            const Icon = HIGHLIGHT_ICONS[h.icon];
            return (
              <li key={h.text} className="flex items-center gap-3 rounded-2xl border bg-white p-4">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-cream-deep">
                  <Icon aria-hidden="true" className="size-5 text-sage-deep" />
                </span>
                <span className="font-medium">{h.text}</span>
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}

function Featured({ plants, plantCount }: { plants: StaticPlant[]; plantCount: number }) {
  const { state } = useLivePlants();
  return (
    <section aria-labelledby="featured-heading">
      <Container className="py-12">
        <SectionHeading id="featured-heading" kicker="In the nursery now">
          Featured plants
        </SectionHeading>
        {/* A grid, not a carousel: no sideways swiping on main content. */}
        <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {plants.map((p) => (
            <li key={p.id}>
              <PlantCard plant={p} live={state} />
            </li>
          ))}
        </ul>
        <p className="mt-6">
          <TextLink to="/plants" className="inline-flex min-h-11 items-center gap-1 font-semibold">
            See all {plantCount} plants <ArrowRight aria-hidden="true" className="size-4" />
          </TextLink>
        </p>
      </Container>
    </section>
  );
}

function ThisWeek() {
  const { announcements } = useSiteStatus();
  const now = useNow();
  const list = now ? currentAnnouncements(announcements, now) : announcements;
  return (
    <section aria-labelledby="week-heading" className="bg-cream-deep">
      <OrganicDivider fill="fill-cream" flip />
      <Container className="py-12">
        <SectionHeading id="week-heading" kicker="Thursdays & Saturdays">
          This week at the nursery
        </SectionHeading>
        <div className="grid gap-6 md:grid-cols-2">
          <div className={`${cardClass} p-6`}>
            <HoursCard headingId="week-hours" headingLevel="h3" />
          </div>
          <div className={`${cardClass} flex flex-col gap-4 p-6`}>
            <h3 className="font-serif text-xl font-semibold">News</h3>
            {list.length > 0 ? (
              <ul className="space-y-4">
                {list.map((a) => (
                  <li key={a.id} className="flex gap-3">
                    <Megaphone aria-hidden="true" className="mt-1 size-5 shrink-0 text-sage-deep" />
                    <p>
                      {a.message}{' '}
                      {a.link_url && (
                        <a href={a.link_url} className={`${linkClass} font-semibold`}>
                          {a.link_label || 'Learn more'}
                        </a>
                      )}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p>
                No special announcements right now. Follow us on{' '}
                <a href={business.social.instagram} className={linkClass} target="_blank" rel="noopener noreferrer">
                  Instagram
                </a>{' '}
                for what’s blooming and new arrivals.
              </p>
            )}
            <p className="mt-auto">
              <TextLink to="/visit" className="inline-flex min-h-11 items-center font-semibold">
                Directions and visiting tips
              </TextLink>
            </p>
          </div>
        </div>
      </Container>
      <OrganicDivider fill="fill-cream" />
    </section>
  );
}

function ContainerExplainer() {
  const explainer = site.containerExplainer!;
  return (
    <section aria-labelledby="containers-heading">
      <Container className="py-12">
        <SectionHeading id="containers-heading">{explainer.title}</SectionHeading>
        <div className="max-w-prose space-y-4">
          {explainer.paragraphs.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
      </Container>
    </section>
  );
}

function Perks() {
  return (
    <section aria-labelledby="perks-heading">
      <Container className="py-12">
        <SectionHeading id="perks-heading" kicker="Save a little">
          Perks and returns
        </SectionHeading>
        <ul className="grid gap-4 md:grid-cols-3">
          {business.perks.map((perk, i) => {
            const Icon = i === 0 ? Tag : Recycle;
            return (
              <li key={perk} className={`${cardClass} flex gap-3 p-5`}>
                <Icon aria-hidden="true" className="mt-1 size-5 shrink-0 text-sage-deep" />
                <span>{perk}</span>
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}

function Newsletter() {
  return (
    <section aria-labelledby="newsletter-heading">
      <Container className="py-12">
        <div className="rounded-[2rem] border bg-white p-6 sm:p-10">
          <SectionHeading id="newsletter-heading" kicker="Stay in the loop">
            Get nursery news by email
          </SectionHeading>
          <NewsletterForm source="home" headingId="newsletter-heading" />
        </div>
      </Container>
    </section>
  );
}

function VisitCta() {
  return (
    <section aria-labelledby="visit-cta-heading" className="bg-sage-deep text-cream">
      <Container className="flex flex-col gap-6 py-12 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 id="visit-cta-heading" className="font-serif text-3xl font-semibold">
            Come see us in Fremont
          </h2>
          <p className="mt-2 flex items-start gap-2 text-lg">
            <MapPin aria-hidden="true" className="mt-1 size-5 shrink-0" />
            {fullAddress}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          {/* Inverted primary button for the dark band: soil on cream 11.77:1. */}
          <a
            href={mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-cream px-6 text-lg font-semibold text-soil hover:bg-cream-deep"
          >
            Get directions
            <ArrowRight aria-hidden="true" className="size-5" />
          </a>
          <a
            href={`tel:${business.phone.e164}`}
            className="inline-flex min-h-11 items-center gap-2 px-2 font-semibold underline underline-offset-4"
          >
            <Phone aria-hidden="true" className="size-4" />
            {business.phone.display}
          </a>
        </div>
      </Container>
    </section>
  );
}
