import { describe, it, expect, vi, afterEach } from 'vitest';
import { addBusinessHours, calculateDueTime } from './businessHours.js';

afterEach(() => {
  vi.useRealTimers();
});

describe('Business Hours SLA', () => {
  it('should skip Saturday and Sunday', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-18T15:00:00Z')); // Friday 3 PM

    const startTime = new Date();
    const holidays: string[] = [];
    
    // Add 20 business hours (should skip weekend)
    const result = addBusinessHours(startTime, 20, holidays);

    // Friday 3 PM + 2 hours = Friday 5 PM (closing)
    // Then skip weekend (Sat 19th, Sun 20th)
    // Monday 9 AM + 18 hours = Tuesday 11 AM
    const expectedDeadline = new Date('2026-12-23T11:00:00Z'); // Monday 11 AM

    expect(startTime.getUTCDay()).toBe(5); // Friday
    expect(result.toISOString()).toBe(expectedDeadline.toISOString());
  });

  it('should skip a public holiday', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-18T15:00:00Z')); // Friday 3 PM

    const startTime = new Date();
    const holidays = ['2026-12-21']; // Monday is a holiday

    // Add 20 business hours (should skip weekend AND Monday holiday)
    const result = addBusinessHours(startTime, 20, holidays);

    // Friday 3 PM + 2 hours = Friday 5 PM (closing)
    // Skip weekend (Sat 19th, Sun 20th)
    // Skip Monday 21st (holiday)
    // Tuesday 9 AM + 18 hours = Wednesday 11 AM
    const expectedDeadline = new Date('2026-12-24T11:00:00Z'); // Tuesday 11 AM

    expect(startTime.getUTCDay()).toBe(5); // Friday
    expect(result.toISOString()).toBe(expectedDeadline.toISOString());
  });

  it('should handle ticket raised outside business hours', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-18T22:00:00Z')); // Friday 10 PM (after hours)

    const startTime = new Date();
    const holidays: string[] = [];

    // Should move to next business day (Monday 9 AM) then add hours
    const result = calculateDueTime(startTime, 4, holidays);

    // Friday 10 PM -> skip to Monday 9 AM (next business day)
    // Monday 9 AM + 4 hours = Monday 1 PM
    const expectedDeadline = new Date('2026-12-21T13:00:00Z'); // Monday 1 PM

    expect(result.toISOString()).toBe(expectedDeadline.toISOString());
  });

  it('should handle ticket raised before business hours', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-22T07:00:00Z')); // Monday 7 AM (before hours)

    const startTime = new Date();
    const holidays: string[] = [];

    // Should move to 9 AM then add hours
    const result = calculateDueTime(startTime, 2, holidays);

    // Monday 7 AM -> Monday 9 AM (business start)
    // Monday 9 AM + 2 hours = Monday 11 AM
    const expectedDeadline = new Date('2026-12-22T11:00:00Z'); // Tuesday 11 AM

    expect(result.toISOString()).toBe(expectedDeadline.toISOString());
  });

  it('should handle multiple days of business hours', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-21T10:00:00Z')); // Monday 10 AM

    const startTime = new Date();
    const holidays: string[] = [];

    // Add 24 business hours (3 full days)
    const result = addBusinessHours(startTime, 24, holidays);

    // Monday 10 AM + 7 hours = Monday 5 PM
    // Tuesday 9 AM - 5 PM = 8 hours (total: 15 hours)
    // Wednesday 9 AM - 5 PM = 8 hours (total: 23 hours)
    // Thursday 9 AM + 1 hour = Thursday 10 AM
    const expectedDeadline = new Date('2026-12-24T10:00:00Z'); // Thursday 10 AM

    expect(result.toISOString()).toBe(expectedDeadline.toISOString());
  });
});

