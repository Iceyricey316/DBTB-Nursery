import { describe, expect, it } from 'vitest';
import { addDays, formatTime, getOpenStatus, getPickupDates, localNow } from './hours';

// November 2026 is Pacific Standard Time (UTC-8). Thu = Nov 19, Fri = Nov 20, Sat = Nov 21.
const pst = (local: string) => new Date(`${local}-08:00`);

describe('getOpenStatus', () => {
  it('says opens later before opening on a Thursday', () => {
    expect(getOpenStatus(pst('2026-11-19T09:00'))).toEqual({ kind: 'opens_later_today', opensAt: '10 AM' });
  });

  it('says open during hours', () => {
    expect(getOpenStatus(pst('2026-11-19T10:00'))).toEqual({ kind: 'open', closesAt: '4 PM' });
    expect(getOpenStatus(pst('2026-11-21T15:59'))).toEqual({ kind: 'open', closesAt: '4 PM' });
  });

  it('is closed at closing time and points to Saturday', () => {
    expect(getOpenStatus(pst('2026-11-19T16:00'))).toEqual({
      kind: 'closed',
      reason: null,
      next: { date: '2026-11-21', weekday: 'Saturday', opensAt: '10 AM', isTomorrow: false },
    });
  });

  it('flags tomorrow on a Friday', () => {
    const status = getOpenStatus(pst('2026-11-20T12:00'));
    expect(status.kind === 'closed' && status.next?.isTomorrow).toBe(true);
  });

  it('uses Pacific time, not the visitor’s time zone', () => {
    // 02:00 UTC Friday is still 6 PM Thursday in Fremont.
    expect(localNow(new Date('2026-11-20T02:00:00Z'))).toMatchObject({ date: '2026-11-19', isoWeekday: 4 });
    // 17:00 UTC Thursday is 9 AM in Fremont: not open yet.
    expect(getOpenStatus(new Date('2026-11-19T17:00:00Z')).kind).toBe('opens_later_today');
  });

  it('honors a closure today and skips closures when finding the next opening', () => {
    const closures = [
      { closed_on: '2026-11-19', reason: 'At the Wildflower Show' },
      { closed_on: '2026-11-21', reason: null },
    ];
    expect(getOpenStatus(pst('2026-11-19T11:00'), closures)).toEqual({
      kind: 'closed',
      reason: 'At the Wildflower Show',
      next: { date: '2026-11-26', weekday: 'Thursday', opensAt: '10 AM', isTomorrow: false },
    });
  });
});

describe('getPickupDates', () => {
  it('lists the next Thursdays and Saturdays', () => {
    const dates = getPickupDates(pst('2026-11-15T12:00')).map((d) => d.date);
    expect(dates).toEqual([
      '2026-11-19', '2026-11-21', '2026-11-26', '2026-11-28',
      '2026-12-03', '2026-12-05', '2026-12-10', '2026-12-12',
    ]);
  });

  it('includes today only before closing time', () => {
    expect(getPickupDates(pst('2026-11-19T15:00'))[0].date).toBe('2026-11-19');
    expect(getPickupDates(pst('2026-11-19T16:00'))[0].date).toBe('2026-11-21');
  });

  it('skips closures and stays within the window', () => {
    const dates = getPickupDates(pst('2026-11-15T12:00'), [{ closed_on: '2026-11-21', reason: null }], {
      count: 100,
      maxDaysAhead: 14,
    }).map((d) => d.date);
    expect(dates).toEqual(['2026-11-19', '2026-11-26', '2026-11-28']);
  });
});

describe('helpers', () => {
  it('formats times', () => {
    expect(formatTime('10:00')).toBe('10 AM');
    expect(formatTime('16:30')).toBe('4:30 PM');
    expect(formatTime('00:00')).toBe('12 AM');
    expect(formatTime('12:00')).toBe('12 PM');
  });

  it('adds days across DST changes', () => {
    expect(addDays('2027-03-13', 1)).toBe('2027-03-14');
    expect(addDays('2026-10-31', 2)).toBe('2026-11-02');
  });
});
