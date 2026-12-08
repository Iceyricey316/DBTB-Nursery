import { Recycle, ShoppingBag, Tag } from 'lucide-react';
import { BotanicalSprig } from '~/components/Botanical';
import { Container, SectionHeading, cardClass, linkClass } from '~/components/ui';
import { business, site } from '~/config/business';
import { seo } from '~/lib/seo';
import type { Route } from './+types/about';

export function meta({}: Route.MetaArgs) {
  return seo({
    title: 'About',
    path: '/about',
    description: `${business.name} grows plants native to Hayward, Fremont and Alameda County, with local ecotypes of many species. Perks, pot returns and nursery merch.`,
  });
}

export default function About() {
  return (
    <Container className="py-10">
      <div className="grid gap-8 md:grid-cols-[2fr_1fr] md:items-center">
        <div>
          <h1 className="font-serif text-4xl font-semibold">About the nursery</h1>
          <div className="mt-4 max-w-prose space-y-4 text-lg">
            <p>{business.about}</p>
            {site.aboutParagraphs.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
          <p className="mt-4 text-soil-muted">{business.focus}.</p>
        </div>
        <BotanicalSprig className="mx-auto hidden h-64 text-sage md:block" />
      </div>

      {site.aboutImages.length > 0 && (
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {site.aboutImages.map((img) => (
            <li key={img.src}>
              <img src={img.src} alt={img.alt} width={img.width} height={img.height} loading="lazy" className="aspect-[4/3] w-full rounded-3xl object-cover" />
            </li>
          ))}
        </ul>
      )}

      {site.containerExplainer && (
        <section aria-labelledby="containers-heading" className="mt-12">
          <SectionHeading id="containers-heading">{site.containerExplainer.title}</SectionHeading>
          <div className="max-w-prose space-y-4">
            {site.containerExplainer.paragraphs.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
        </section>
      )}

      <section aria-labelledby="perks-heading" className="mt-12">
        <SectionHeading id="perks-heading">Perks and returns</SectionHeading>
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
      </section>

      <section aria-labelledby="merch-heading" className="mt-12">
        <SectionHeading id="merch-heading" kicker="Available at the nursery">
          Merch
        </SectionHeading>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {business.merch.map((item) => {
            const img = site.merchImages[item.name];
            return (
              <li key={item.name} className={`${cardClass} flex flex-col overflow-hidden`}>
                {img ? (
                  <img src={img.src} alt={img.alt} width={img.width} height={img.height} loading="lazy" className="aspect-square w-full object-cover" />
                ) : (
                  <div aria-hidden="true" className="flex aspect-[4/3] items-center justify-center bg-cream-deep">
                    <ShoppingBag className="size-10 text-sage-deep" />
                  </div>
                )}
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="flex items-baseline justify-between gap-2 font-serif text-lg font-semibold">
                    {item.name}
                    <span className="font-sans text-base tabular-nums">{item.price}</span>
                  </h3>
                  <p className="mt-1 text-soil-muted">{item.description}</p>
                </div>
              </li>
            );
          })}
        </ul>
        <p className="mt-4">Merch is sold at the nursery only. Ask us about sizes and colors.</p>
      </section>

      <section aria-labelledby="follow-heading" className="mt-12 rounded-3xl bg-cream-deep p-6">
        <h2 id="follow-heading" className="font-serif text-xl font-semibold">
          Events and news
        </h2>
        <p className="mt-2 max-w-prose">
          We post plant sales, events and what’s blooming on{' '}
          <a href={business.social.instagram} className={linkClass} target="_blank" rel="noopener noreferrer">
            Instagram
          </a>{' '}
          and{' '}
          <a href={business.social.facebook} className={linkClass} target="_blank" rel="noopener noreferrer">
            Facebook
          </a>
          . Event days also appear in the banner at the top of this site.
        </p>
      </section>
    </Container>
  );
}
