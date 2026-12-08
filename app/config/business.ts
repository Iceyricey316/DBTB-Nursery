// Everything about the nursery that might change lives here.
// Edit this file to update hours, contact info or links across the whole site
// (header, footer, Visit page, "open today" badge, SEO data).

export type WeeklyHours = {
  /** ISO weekday: 1 = Monday … 7 = Sunday */
  isoWeekday: number;
  /** 24-hour "HH:MM" in the nursery's time zone */
  opens: string;
  closes: string;
};

export const business = {
  name: 'Down by the Bay Nursery',
  shortName: 'Down by the Bay',
  url: 'https://downbythebaynursery.org',
  description:
    'Native plant nursery in Fremont, CA, specializing in plants local to Hayward, Fremont and Alameda County. Most plants $3–$9 in Deepots and Conetainers.',

  address: {
    street: '38255 Blacow Rd.',
    city: 'Fremont',
    region: 'CA',
    postalCode: '94536',
    country: 'US',
  },
  timeZone: 'America/Los_Angeles',

  // Changing which days are open also changes which days customers can pick
  // up orders. Pickup days are enforced in the database too
  // (submit_order_request and the order_requests check): update both.
  hours: [
    { isoWeekday: 4, opens: '10:00', closes: '16:00' }, // Thursday
    { isoWeekday: 6, opens: '10:00', closes: '16:00' }, // Saturday
  ] satisfies WeeklyHours[],

  email: 'DBTBnursery@gmail.com',
  phone: { display: '847-345-9949', e164: '+18473459949' },

  social: {
    instagram: 'https://www.instagram.com/downbythebaynursery',
    facebook: 'https://www.facebook.com/profile.php?id=61556636576648',
  },

  serviceArea: 'Alameda County',
  priceRange: '$3–$9',
  containers: ['Deepots', 'Conetainers'],
  services: ['Retail native plants', 'Deepots and Conetainers', 'Online pickup orders', 'In-store pickup'],
  focus: 'Plants native to Hayward, Fremont and Alameda County',

  // Copy carried over from the previous site (typos fixed, wording kept).
  about:
    'Down by the Bay is a nursery specializing in plants local to Hayward and the surrounding cities. We offer ecotypes of many species and are happy to provide appropriate plants for your location. Whether you need a couple plants or a couple hundred, reach out for your project needs!',
  perks: [
    'Follow us on Instagram and tag us in your posts after planting to receive $1 off your purchase (every time you tag us!)',
    'Return your pots for a discount!',
    'Return your mason jars for a discount!',
  ],

  merch: [
    { name: 'T-shirt', price: '$25', description: 'Available in Pistachio or undyed Natural, these soft and comfortable t-shirts will be sure to turn heads!' },
    { name: 'Stickers', price: '$3 or 2/$5', description: 'UV proof and matte finish. People will ask questions because they are so cute! Logo or Curlew in Flight.' },
    { name: 'Coffee mug', price: '$12', description: 'Have your morning beverage with us, in spirit!' },
    { name: 'Sweaters', price: '$35', description: 'The comfiest!' },
  ],
} as const;

// ---------------------------------------------------------------------------
// Owner content. Everything below can be filled in later without touching any
// page code: edit the values here, and put image files in public/images/.
// Empty lists and nulls hide the related section (or show a fallback).
// ---------------------------------------------------------------------------

export type SiteImage = {
  /** Path under public/, e.g. "/images/hero.webp" */
  src: string;
  /** Describe what's in the photo for screen readers (not "photo of"). */
  alt: string;
  /** Intrinsic size in pixels, used to reserve space and avoid layout jumps. */
  width: number;
  height: number;
};

/** Values the database accepts for subscribers.interests (see the subscribers check). Adding one needs a migration. */
export type SubscribeInterest = 'newsletter' | 'inventory';

export type SiteContent = {
  hero: {
    headline: string;
    subline: string;
    /** null = text-only hero with the botanical illustration. */
    image: SiteImage | null;
  };
  /** Short intro under the hero (2–3 sentences). */
  intro: string;
  /** Three short points shown with icons under the intro. */
  highlights: readonly { icon: 'leaf' | 'sprout' | 'tag'; text: string }[];
  /**
   * Plant slugs to feature on the home page, in order (4–8 works best).
   * Empty = use plants marked "featured" in the database; none = section hidden.
   */
  featuredPlantSlugs: readonly string[];
  /** Optional "Why Deepots & Conetainers?" section on Home and About. */
  containerExplainer: { title: string; paragraphs: readonly string[] } | null;
  /** Extra About paragraphs after the main story. */
  aboutParagraphs: readonly string[];
  /** Photos shown on About (owner, nursery, plants). */
  aboutImages: readonly SiteImage[];
  /** Parking, entrance, accessibility, payment, what to bring. Empty = "call or email us" fallback. */
  visitNotes: readonly { title: string; text: string }[];
  /** Merch photos, keyed by the merch item name above. */
  merchImages: Readonly<Record<string, SiteImage>>;
  /** Checkboxes on the subscribe form. Leave one entry to hide the choice. */
  subscribeInterests: readonly { value: SubscribeInterest; label: string; description: string }[];
  /** Image for link previews (Open Graph), 1200×630 recommended. null = no preview image. */
  ogImage: SiteImage | null;
};

export const site: SiteContent = {
  hero: {
    headline: 'Native plants for Hayward, Fremont & Alameda County',
    subline: 'Local ecotypes grown in Fremont. Most plants $3–$9 in Deepots and Conetainers.',
    image: null,
  },
  intro:
    'Down by the Bay is a small nursery growing plants local to Hayward and the surrounding cities. Tell us where you’re planting and we’ll help you choose what will thrive there.',
  highlights: [
    { icon: 'leaf', text: 'Local ecotypes of Bay Area natives' },
    { icon: 'tag', text: 'Most plants $3–$9 in Deepots and Conetainers' },
    { icon: 'sprout', text: 'A couple plants or a couple hundred' },
  ],
  featuredPlantSlugs: [],
  containerExplainer: null,
  aboutParagraphs: [],
  aboutImages: [],
  visitNotes: [],
  merchImages: {},
  subscribeInterests: [
    { value: 'newsletter', label: 'Newsletter', description: 'Events, sales and nursery news' },
    { value: 'inventory', label: 'Inventory updates', description: 'When new plants are ready' },
  ],
  ogImage: null,
};

export const fullAddress = `${business.address.street}, ${business.address.city}, ${business.address.region} ${business.address.postalCode}`;
export const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fullAddress)}`;
export const appleMapsUrl = `https://maps.apple.com/?q=${encodeURIComponent(fullAddress)}`;
export const mapEmbedUrl = `https://www.google.com/maps?q=${encodeURIComponent(fullAddress)}&output=embed`;
