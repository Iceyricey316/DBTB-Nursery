import { Mail, Phone } from 'lucide-react';
import { NewsletterForm } from '~/components/NewsletterForm';
import { Container, cardClass, linkClass } from '~/components/ui';
import { business } from '~/config/business';
import { localBusinessJsonLd, seo } from '~/lib/seo';
import type { Route } from './+types/contact';

export function meta({}: Route.MetaArgs) {
  return seo({
    title: 'Contact',
    path: '/contact',
    description: `Call, email or message ${business.name} about plants, larger projects or pickup. Sign up for nursery news and inventory updates.`,
    jsonLd: localBusinessJsonLd(),
  });
}

export default function Contact() {
  return (
    <Container className="py-10">
      <h1 className="font-serif text-4xl font-semibold">Contact us</h1>
      <p className="mt-3 max-w-prose text-lg text-soil-muted">
        Questions about a plant, or planning a project with a couple hundred? Reach out and we’ll help you choose.
      </p>

      <ul className="mt-8 grid gap-4 sm:grid-cols-2">
        <li>
          <a href={`mailto:${business.email}`} className={`${cardClass} flex min-h-24 items-center gap-4 p-5 hover:border-border-strong`}>
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-cream-deep">
              <Mail aria-hidden="true" className="size-5 text-sage-deep" />
            </span>
            <span>
              <span className="block font-semibold">Email</span>
              <span className="text-sage-deep underline underline-offset-4 [overflow-wrap:anywhere]">{business.email}</span>
            </span>
          </a>
        </li>
        <li>
          <a href={`tel:${business.phone.e164}`} className={`${cardClass} flex min-h-24 items-center gap-4 p-5 hover:border-border-strong`}>
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-cream-deep">
              <Phone aria-hidden="true" className="size-5 text-sage-deep" />
            </span>
            <span>
              <span className="block font-semibold">Call</span>
              <span className="text-sage-deep underline underline-offset-4">{business.phone.display}</span>
            </span>
          </a>
        </li>
      </ul>
      <p className="mt-4">
        Or message us on{' '}
        <a href={business.social.instagram} className={linkClass} target="_blank" rel="noopener noreferrer">
          Instagram
        </a>{' '}
        or{' '}
        <a href={business.social.facebook} className={linkClass} target="_blank" rel="noopener noreferrer">
          Facebook
        </a>
        .
      </p>

      <section id="subscribe" aria-labelledby="subscribe-heading" className="mt-12 scroll-mt-8 rounded-[2rem] border bg-white p-6 sm:p-10">
        <h2 id="subscribe-heading" className="font-serif text-2xl font-semibold">
          Get nursery news and inventory updates
        </h2>
        <p className="mt-2 mb-6 max-w-prose text-soil-muted">Hear about new plants, sales and events by email.</p>
        <NewsletterForm source="contact" headingId="subscribe-heading" />
      </section>
    </Container>
  );
}
