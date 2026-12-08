import { Megaphone } from 'lucide-react';
import { Link } from 'react-router';
import { useNow } from '~/hooks/useNow';
import { currentAnnouncements } from '~/lib/site';
import { useSiteStatus } from './SiteStatus';

/** Site-wide banner above the header. Hidden when there's no active announcement. */
export function AnnouncementBanner() {
  const { announcements } = useSiteStatus();
  const now = useNow();
  // Before mount, show what was built into the page; after, drop expired ones.
  const list = now ? currentAnnouncements(announcements, now) : announcements;
  const a = list[0];
  if (!a) return null;

  const external = a.link_url?.startsWith('https://');
  return (
    <aside aria-label="Announcement" className="bg-sage-deep text-cream">
      <p className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-3 gap-y-1 px-4 py-2.5 text-center text-sm font-medium sm:px-6">
        <Megaphone aria-hidden="true" className="size-4 shrink-0" />
        <span>{a.message}</span>
        {a.link_url && (
          external ? (
            <a href={a.link_url} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4 sm:min-h-0" target="_blank" rel="noopener noreferrer">
              {a.link_label || 'Learn more'}
            </a>
          ) : (
            <Link to={a.link_url} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4 sm:min-h-0">
              {a.link_label || 'Learn more'}
            </Link>
          )
        )}
      </p>
    </aside>
  );
}
