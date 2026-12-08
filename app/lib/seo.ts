// Per-page meta tags, Open Graph and LocalBusiness JSON-LD.
// Canonical URLs always point at the real domain, so the vercel.app address
// (also kept out of search by an X-Robots-Tag header in vercel.json) never
// competes with it.
import type { MetaDescriptor } from 'react-router';
import { business, site } from '~/config/business';

type SeoInput = {
  /** Page title without the site name; omit for the home page. */
  title?: string;
  description?: string;
  /** Path starting with "/". */
  path: string;
  noindex?: boolean;
  jsonLd?: object;
};

export function seo({ title, description = business.description, path, noindex, jsonLd }: SeoInput): MetaDescriptor[] {
  const fullTitle = title ? `${title} | ${business.name}` : `${business.name} | Native plant nursery in Fremont, CA`;
  const url = `${business.url}${path === '/' ? '' : path}`;
  const tags: MetaDescriptor[] = [
    { title: fullTitle },
    { name: 'description', content: description },
    { tagName: 'link', rel: 'canonical', href: url },
    { property: 'og:type', content: 'website' },
    { property: 'og:site_name', content: business.name },
    { property: 'og:title', content: title ?? business.name },
    { property: 'og:description', content: description },
    { property: 'og:url', content: url },
    { name: 'twitter:card', content: site.ogImage ? 'summary_large_image' : 'summary' },
  ];
  if (site.ogImage) {
    tags.push(
      { property: 'og:image', content: `${business.url}${site.ogImage.src}` },
      { property: 'og:image:width', content: String(site.ogImage.width) },
      { property: 'og:image:height', content: String(site.ogImage.height) },
      { property: 'og:image:alt', content: site.ogImage.alt },
    );
  }
  if (noindex) tags.push({ name: 'robots', content: 'noindex' });
  if (jsonLd) tags.push({ 'script:ld+json': jsonLd });
  return tags;
}

const DAY_URIS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/** schema.org GardenStore, built from business.ts so it always matches the footer. */
export function localBusinessJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'GardenStore',
    '@id': `${business.url}/#business`,
    name: business.name,
    description: business.description,
    url: business.url,
    email: business.email,
    telephone: business.phone.e164,
    priceRange: business.priceRange,
    areaServed: business.serviceArea,
    address: {
      '@type': 'PostalAddress',
      streetAddress: business.address.street,
      addressLocality: business.address.city,
      addressRegion: business.address.region,
      postalCode: business.address.postalCode,
      addressCountry: business.address.country,
    },
    openingHoursSpecification: business.hours.map((h) => ({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: `https://schema.org/${DAY_URIS[h.isoWeekday - 1]}`,
      opens: h.opens,
      closes: h.closes,
    })),
    sameAs: [business.social.instagram, business.social.facebook],
    ...(site.ogImage ? { image: `${business.url}${site.ogImage.src}` } : {}),
  };
}
