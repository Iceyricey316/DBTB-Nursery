import { Sprout } from 'lucide-react';
import { NavLink } from 'react-router';
import { business, fullAddress, mapsUrl } from '~/config/business';
import { formatTime, weekdayName } from '~/lib/hours';
import { AnnouncementBanner } from './AnnouncementBanner';

// Layout shell: skip link, header with main nav, <main>, footer.
// Colors come from the sage/soil/cream tokens in app.css (ratios listed there).

const NAV = [
  { to: '/plants', label: 'Plants' },
  { to: '/visit', label: 'Visit' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
] as const;

export function SiteShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col font-sans text-base leading-relaxed">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:bg-soil focus:text-cream"
      >
        Skip to main content
      </a>
      <AnnouncementBanner />
      <SiteHeader />
      {/* Pages set their own width so full-bleed sections (hero, bands) are possible. */}
      <main id="main" tabIndex={-1} className="flex-1 focus:outline-none">
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}

function SiteHeader() {
  return (
    <header className="border-b bg-cream-deep">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
        <NavLink to="/" className="inline-flex min-h-11 items-center gap-2 font-serif text-xl font-semibold">
          <Sprout aria-hidden="true" className="size-6 text-sage-deep" />
          {business.name}
        </NavLink>
        <nav aria-label="Main">
          <ul className="flex flex-wrap gap-x-2">
            {NAV.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  className="inline-flex min-h-11 items-center px-2 font-medium text-sage-deep underline-offset-4 hover:text-sage-darker hover:underline aria-[current=page]:underline"
                >
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}

function SiteFooter() {
  return (
    <footer className="border-t bg-cream-deep">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-3 sm:px-6">
        <section aria-labelledby="footer-visit">
          <h2 id="footer-visit" className="font-serif text-lg font-semibold">
            Visit
          </h2>
          <address className="mt-2 not-italic">
            <a href={mapsUrl} className="text-sage-deep underline underline-offset-4 hover:text-sage-darker" target="_blank" rel="noopener noreferrer">
              {fullAddress}
            </a>
          </address>
        </section>

        <section aria-labelledby="footer-hours">
          <h2 id="footer-hours" className="font-serif text-lg font-semibold">
            Hours
          </h2>
          <dl className="mt-2">
            {business.hours.map((h) => (
              <div key={h.isoWeekday} className="flex gap-2">
                <dt className="font-medium">{weekdayName(h.isoWeekday)}</dt>
                <dd>
                  {formatTime(h.opens)}–{formatTime(h.closes)}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="footer-contact">
          <h2 id="footer-contact" className="font-serif text-lg font-semibold">
            Contact
          </h2>
          <ul className="mt-2">
            <li>
              <a href={`mailto:${business.email}`} className="inline-flex min-h-11 items-center text-sage-deep underline underline-offset-4 hover:text-sage-darker">
                {business.email}
              </a>
            </li>
            <li>
              <a href={`tel:${business.phone.e164}`} className="inline-flex min-h-11 items-center text-sage-deep underline underline-offset-4 hover:text-sage-darker">
                {business.phone.display}
              </a>
            </li>
            <li className="flex gap-4">
              <a href={business.social.instagram} className="inline-flex min-h-11 items-center text-sage-deep underline underline-offset-4 hover:text-sage-darker" target="_blank" rel="noopener noreferrer">
                Instagram
              </a>
              <a href={business.social.facebook} className="inline-flex min-h-11 items-center text-sage-deep underline underline-offset-4 hover:text-sage-darker" target="_blank" rel="noopener noreferrer">
                Facebook
              </a>
            </li>
          </ul>
        </section>
      </div>
      <p className="mx-auto max-w-6xl px-4 pb-8 text-sm text-soil-muted sm:px-6">
        © {new Date().getFullYear()} {business.name}
      </p>
    </footer>
  );
}
