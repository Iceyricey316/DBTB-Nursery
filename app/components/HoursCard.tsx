import { CalendarX } from 'lucide-react';
import { business } from '~/config/business';
import { useNow } from '~/hooks/useNow';
import { formatDate, formatTime, weekdayName } from '~/lib/hours';
import { upcomingClosures } from '~/lib/site';
import { OpenStatusBadge } from './OpenStatusBadge';
import { useSiteStatus } from './SiteStatus';

/** Weekly hours, today's status and upcoming closures (next 6 weeks). */
export function HoursCard({ headingId, headingLevel = 'h2' }: { headingId: string; headingLevel?: 'h2' | 'h3' }) {
  const H = headingLevel;
  const { closures } = useSiteStatus();
  const now = useNow();
  const upcoming = now ? upcomingClosures(closures, now) : [];

  return (
    <div>
      <H id={headingId} className="font-serif text-xl font-semibold">
        Hours
      </H>
      <OpenStatusBadge className="mt-3" />
      <dl className="mt-4 space-y-1">
        {business.hours.map((h) => (
          <div key={h.isoWeekday} className="flex justify-between gap-4 border-b border-dashed pb-1 sm:justify-start">
            <dt className="w-28 font-semibold">{weekdayName(h.isoWeekday)}</dt>
            <dd className="tabular-nums">
              {formatTime(h.opens)} – {formatTime(h.closes)}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-sm text-soil-muted">Closed other days. Pacific time.</p>
      {upcoming.length > 0 && (
        <div className="mt-4">
          <p className="font-semibold">Upcoming closures</p>
          <ul className="mt-1 space-y-1">
            {upcoming.map((c) => (
              <li key={c.closed_on} className="flex gap-2">
                <CalendarX aria-hidden="true" className="mt-1 size-4 shrink-0 text-soil-muted" />
                <span>
                  <span className="font-medium">{formatDate(c.closed_on)}</span>
                  {c.reason && <span className="text-soil-muted"> · {c.reason}</span>}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
