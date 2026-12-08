// "Open today?" logic and pickup dates, always computed in the nursery's time
// zone (America/Los_Angeles) regardless of where the visitor is.
import { business, type WeeklyHours } from '~/config/business';

export type Closure = { closed_on: string; reason: string | null };

export type OpenStatus =
  | { kind: 'open'; closesAt: string }
  | { kind: 'opens_later_today'; opensAt: string }
  | { kind: 'closed'; reason: string | null; next: NextOpening | null };

export type NextOpening = { date: string; weekday: string; opensAt: string; isTomorrow: boolean };

type LocalNow = { date: string; isoWeekday: number; minutes: number };

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/** Current date, ISO weekday and minutes-since-midnight in the given time zone. */
export function localNow(now: Date, timeZone: string = business.timeZone): LocalNow {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(now)
      .map((p) => [p.type, p.value]),
  );
  const date = `${parts.year}-${parts.month}-${parts.day}`;
  return { date, isoWeekday: isoWeekdayOf(date), minutes: Number(parts.hour) * 60 + Number(parts.minute) };
}

/** ISO weekday (1 = Mon … 7 = Sun) of a "YYYY-MM-DD" calendar date. */
export function isoWeekdayOf(date: string): number {
  const day = new Date(`${date}T00:00:00Z`).getUTCDay();
  return day === 0 ? 7 : day;
}

/** Calendar arithmetic on "YYYY-MM-DD" strings (UTC-based, so DST can't shift it). */
export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

/** "10:00" -> "10 AM", "16:30" -> "4:30 PM" */
export function formatTime(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return m === 0 ? `${hour12} ${suffix}` : `${hour12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function weekdayName(isoWeekday: number): string {
  return WEEKDAYS[isoWeekday - 1];
}

function hoursFor(date: string, schedule: readonly WeeklyHours[]): WeeklyHours | undefined {
  const isoWeekday = isoWeekdayOf(date);
  return schedule.find((h) => h.isoWeekday === isoWeekday);
}

function nextOpening(
  afterDate: string,
  today: string,
  closures: readonly Closure[],
  schedule: readonly WeeklyHours[],
): NextOpening | null {
  const closed = new Set(closures.map((c) => c.closed_on));
  for (let i = 1; i <= 60; i++) {
    const date = addDays(afterDate, i);
    const hours = hoursFor(date, schedule);
    if (hours && !closed.has(date)) {
      return {
        date,
        weekday: weekdayName(hours.isoWeekday),
        opensAt: formatTime(hours.opens),
        isTomorrow: date === addDays(today, 1),
      };
    }
  }
  return null;
}

export function getOpenStatus(
  now: Date,
  closures: readonly Closure[] = [],
  schedule: readonly WeeklyHours[] = business.hours,
  timeZone: string = business.timeZone,
): OpenStatus {
  const local = localNow(now, timeZone);
  const closureToday = closures.find((c) => c.closed_on === local.date);
  const hours = hoursFor(local.date, schedule);

  if (hours && !closureToday) {
    if (local.minutes < toMinutes(hours.opens)) return { kind: 'opens_later_today', opensAt: formatTime(hours.opens) };
    if (local.minutes < toMinutes(hours.closes)) return { kind: 'open', closesAt: formatTime(hours.closes) };
  }

  return {
    kind: 'closed',
    reason: hours && closureToday ? closureToday.reason : null,
    next: nextOpening(local.date, local.date, closures, schedule),
  };
}

/**
 * Selectable pickup dates: open days that aren't closures, from today (if the
 * nursery hasn't closed yet) through the next 6 weeks. The database enforces
 * the same window in submit_order_request().
 */
export function getPickupDates(
  now: Date,
  closures: readonly Closure[] = [],
  { count = 8, maxDaysAhead = 42 } = {},
  schedule: readonly WeeklyHours[] = business.hours,
  timeZone: string = business.timeZone,
): { date: string; weekday: string }[] {
  const local = localNow(now, timeZone);
  const closed = new Set(closures.map((c) => c.closed_on));
  const dates: { date: string; weekday: string }[] = [];

  for (let i = 0; i <= maxDaysAhead && dates.length < count; i++) {
    const date = addDays(local.date, i);
    const hours = hoursFor(date, schedule);
    if (!hours || closed.has(date)) continue;
    if (i === 0 && local.minutes >= toMinutes(hours.closes)) continue;
    dates.push({ date, weekday: weekdayName(hours.isoWeekday) });
  }
  return dates;
}

/** "2026-04-25" -> "Saturday, April 25" (a calendar date, so no time zone shift). */
export function formatDate(date: string, style: 'long' | 'short' = 'long'): string {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    weekday: style,
    month: style,
    day: 'numeric',
  }).format(new Date(`${date}T00:00:00Z`));
}

/** Badge text for an OpenStatus: a short label plus an optional detail line. */
export function describeOpenStatus(status: OpenStatus): { label: string; detail: string | null; open: boolean } {
  switch (status.kind) {
    case 'open':
      return { label: 'Open now', detail: `until ${status.closesAt}`, open: true };
    case 'opens_later_today':
      return { label: `Opens today at ${status.opensAt}`, detail: null, open: false };
    case 'closed': {
      const next = status.next
        ? `Opens ${status.next.isTomorrow ? 'tomorrow' : status.next.weekday} at ${status.next.opensAt}`
        : null;
      if (status.reason) return { label: 'Closed today', detail: [status.reason, next].filter(Boolean).join(' · '), open: false };
      return { label: next ?? 'Closed', detail: null, open: false };
    }
  }
}
