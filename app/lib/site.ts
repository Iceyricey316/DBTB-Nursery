// Site-wide data from Supabase: the announcement banner and closure days.
// Fetched at build time (so the banner is in the HTML and nothing jumps) and
// again in the browser, so a banner that expired or was scheduled since the
// last build is still right. Edits to either table also trigger a rebuild
// (supabase/migrations/*_rebuild_on_announcements.sql).
import { addDays, localNow, type Closure } from './hours';
import { getSupabase } from './supabase';

export type Announcement = {
  id: string;
  message: string;
  link_url: string | null;
  link_label: string | null;
  starts_at: string | null;
  ends_at: string | null;
};

export type SiteStatus = { announcements: Announcement[]; closures: Closure[] };

export async function fetchSiteStatus(now: Date = new Date()): Promise<SiteStatus> {
  const supabase = getSupabase();
  // Yesterday in Pacific time, so a closure "today" is never dropped by a UTC date.
  const since = addDays(localNow(now).date, -1);
  const [announcements, closures] = await Promise.all([
    // RLS already limits anon to active announcements inside their date window.
    supabase
      .from('announcements')
      .select('id, message, link_url, link_label, starts_at, ends_at')
      .order('created_at', { ascending: false }),
    supabase.from('closures').select('closed_on, reason').gte('closed_on', since).order('closed_on'),
  ]);
  if (announcements.error) throw announcements.error;
  if (closures.error) throw closures.error;
  return { announcements: announcements.data ?? [], closures: closures.data ?? [] };
}

/** Drops announcements outside their window (for a page built before they expired). */
export function currentAnnouncements(list: readonly Announcement[], now: Date): Announcement[] {
  const t = now.getTime();
  return list.filter(
    (a) => (!a.starts_at || Date.parse(a.starts_at) <= t) && (!a.ends_at || Date.parse(a.ends_at) > t),
  );
}

/** Closures from today (Pacific time) through the next `days` days. */
export function upcomingClosures(list: readonly Closure[], now: Date, days = 42): Closure[] {
  const today = localNow(now).date;
  const last = addDays(today, days);
  return list.filter((c) => c.closed_on >= today && c.closed_on <= last);
}
