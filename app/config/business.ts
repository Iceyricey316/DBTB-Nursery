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

export const fullAddress = `${business.address.street}, ${business.address.city}, ${business.address.region} ${business.address.postalCode}`;
export const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fullAddress)}`;
