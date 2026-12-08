import { Navigation, Phone } from 'lucide-react';
import { business, mapsUrl } from '~/config/business';

/** Sticky Directions / Call bar on phones (Visit and plant pages, D9). */
export function MobileActionBar() {
  return (
    <>
      {/* Keeps the footer from hiding behind the bar. */}
      <div aria-hidden="true" className="h-20 md:hidden" />
      <nav
        aria-label="Quick actions"
        className="fixed inset-x-0 bottom-0 z-40 border-t bg-cream-deep pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <div className="grid grid-cols-2 gap-3 px-4 py-3">
          <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="btn-primary gap-2">
            <Navigation aria-hidden="true" className="size-4" />
            Directions
          </a>
          <a
            href={`tel:${business.phone.e164}`}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border-2 border-sage-deep font-semibold text-sage-deep"
          >
            <Phone aria-hidden="true" className="size-4" />
            Call
          </a>
        </div>
      </nav>
    </>
  );
}
