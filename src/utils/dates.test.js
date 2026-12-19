import { describe, it, expect } from 'vitest';
import { getEventTiming, isLeapYear, occurrenceInYear } from './dates.js';

describe('date calculations', () => {
  it('moves an already passed event to next year', () => {
    const timing = getEventTiming({ date: '2000-05-10', type: 'birthday' }, new Date(2026, 5, 11));
    expect(timing.nextDate.getFullYear()).toBe(2027);
    expect(timing.daysLeft).toBe(333);
    expect(timing.anniversary).toBe(27);
  });

  it('returns zero days for event today', () => {
    const timing = getEventTiming({ date: '1995-12-12', type: 'birthday' }, new Date(2026, 11, 12));
    expect(timing.daysLeft).toBe(0);
    expect(timing.anniversary).toBe(31);
  });

  it('observes Feb 29 on Feb 28 in a non-leap year', () => {
    expect(isLeapYear(2024)).toBe(true);
    expect(isLeapYear(2100)).toBe(false);
    expect(occurrenceInYear(2, 29, 2025).getDate()).toBe(28);
    const timing = getEventTiming({ date: '2000-02-29', type: 'birthday' }, new Date(2025, 1, 27));
    expect(timing.nextDate.getDate()).toBe(28);
    expect(timing.daysLeft).toBe(1);
  });

  it('uses Feb 29 in leap years', () => {
    const timing = getEventTiming({ date: '2000-02-29', type: 'birthday' }, new Date(2024, 1, 27));
    expect(timing.nextDate.getDate()).toBe(29);
    expect(timing.daysLeft).toBe(2);
  });
});