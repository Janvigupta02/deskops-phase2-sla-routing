/**
 * Business hours configuration
 */
export const BUSINESS_HOURS = {
  START: 9, // 9 AM
  END: 17,  // 5 PM
} as const;

/**
 * Check if a date is a weekend (Saturday or Sunday)
 */
export function isWeekend(date: Date): boolean {
  const day = date.getUTCDay();
  return day === 0 || day === 6; // Sunday = 0, Saturday = 6
}

/**
 * Check if a date is a holiday
 */
export function isHoliday(date: Date, holidays: string[]): boolean {
  const dateStr = date.toISOString().slice(0, 10);
  return holidays.includes(dateStr);
}

/**
 * Check if a date is a business day (not weekend, not holiday)
 */
export function isBusinessDay(date: Date, holidays: string[] = []): boolean {
  return !isWeekend(date) && !isHoliday(date, holidays);
}

/**
 * Move to the next business day at opening time
 */
export function moveToNextBusinessDay(date: Date, holidays: string[] = []): Date {
  const result = new Date(date);
  result.setUTCDate(result.getUTCDate() + 1);
  result.setUTCHours(BUSINESS_HOURS.START, 0, 0, 0);

  // Keep moving forward until we find a business day
  while (!isBusinessDay(result, holidays)) {
    result.setUTCDate(result.getUTCDate() + 1);
    result.setUTCHours(BUSINESS_HOURS.START, 0, 0, 0);
  }

  return result;
}

/**
 * Move a time to the start of business hours if it's outside
 */
export function normalizeToBusinessHours(date: Date, holidays: string[] = []): Date {
  const result = new Date(date);
  const hour = result.getUTCHours();

  // If not a business day, move to next business day
  if (!isBusinessDay(result, holidays)) {
    return moveToNextBusinessDay(result, holidays);
  }

  // If before business hours, move to start
  if (hour < BUSINESS_HOURS.START) {
    result.setUTCHours(BUSINESS_HOURS.START, 0, 0, 0);
    return result;
  }

  // If after business hours, move to next business day
  if (hour >= BUSINESS_HOURS.END) {
    return moveToNextBusinessDay(result, holidays);
  }

  // Already within business hours
  return result;
}

/**
 * Calculate due time by adding business hours to a start time.
 * Automatically normalizes start time to business hours.
 * 
 * @param start - The starting timestamp
 * @param hours - Number of business hours to add
 * @param holidays - Array of holiday dates in 'YYYY-MM-DD' format
 * @returns The calculated due time
 */
export function calculateDueTime(
  start: Date,
  hours: number,
  holidays: string[] = []
): Date {
  // Normalize start time to business hours
  const normalized = normalizeToBusinessHours(start, holidays);
  
  // Add business hours from normalized time
  return addBusinessHours(normalized, hours, holidays);
}

/**
 * Add business hours to a date, respecting weekends and holidays.
 * Assumes the start date is already within business hours.
 * Use calculateDueTime() if you need automatic normalization.
 * 
 * @param start - The starting timestamp (should be within business hours)
 * @param hours - Number of business hours to add
 * @param holidays - Array of holiday dates in 'YYYY-MM-DD' format
 * @returns The calculated end time
 */
export function addBusinessHours(
  start: Date,
  hours: number,
  holidays: string[] = []
): Date {
  const result = new Date(start);
  let remaining = hours;

  while (remaining > 0) {
    const day = result.getUTCDay();
    const date = result.toISOString().slice(0, 10);

    // Skip weekends and public holidays
    if (day === 0 || day === 6 || holidays.includes(date)) {
      result.setUTCDate(result.getUTCDate() + 1);
      result.setUTCHours(BUSINESS_HOURS.START, 0, 0, 0);
      continue;
    }

    // Move start time to business opening if before
    if (result.getUTCHours() < BUSINESS_HOURS.START) {
      result.setUTCHours(BUSINESS_HOURS.START, 0, 0, 0);
    }

    // Move to next working day if after closing
    if (result.getUTCHours() >= BUSINESS_HOURS.END) {
      result.setUTCDate(result.getUTCDate() + 1);
      result.setUTCHours(BUSINESS_HOURS.START, 0, 0, 0);
      continue;
    }

    // Calculate closing time for today
    const closingTime = new Date(result);
    closingTime.setUTCHours(BUSINESS_HOURS.END, 0, 0, 0);

    // Calculate available hours until closing
    const availableHours = (closingTime.getTime() - result.getTime()) / 3600000;

    // Use what we can from today
    const usedHours = Math.min(remaining, availableHours);

    result.setTime(result.getTime() + usedHours * 3600000);
    remaining -= usedHours;

    // If we used all available hours today and still have remaining,
    // move to next business day
    if (remaining > 0 && usedHours === availableHours) {
      result.setUTCDate(result.getUTCDate() + 1);
      result.setUTCHours(BUSINESS_HOURS.START, 0, 0, 0);
    }
  }

  return result;
}

/**
 * Calculate business hours elapsed between two dates
 * 
 * @param start - Start timestamp
 * @param end - End timestamp
 * @param holidays - Array of holiday dates in 'YYYY-MM-DD' format
 * @returns Number of business hours elapsed
 */
export function calculateElapsedBusinessHours(
  start: Date,
  end: Date,
  holidays: string[] = []
): number {
  if (end <= start) return 0;

  let current = new Date(start);
  let elapsed = 0;

  while (current < end) {
    const day = current.getUTCDay();
    const date = current.toISOString().slice(0, 10);

    // Skip weekends and holidays
    if (day === 0 || day === 6 || holidays.includes(date)) {
      current.setUTCDate(current.getUTCDate() + 1);
      current.setUTCHours(BUSINESS_HOURS.START, 0, 0, 0);
      continue;
    }

    // Normalize to business hours
    const hour = current.getUTCHours();
    if (hour < BUSINESS_HOURS.START) {
      current.setUTCHours(BUSINESS_HOURS.START, 0, 0, 0);
      continue;
    }
    if (hour >= BUSINESS_HOURS.END) {
      current.setUTCDate(current.getUTCDate() + 1);
      current.setUTCHours(BUSINESS_HOURS.START, 0, 0, 0);
      continue;
    }

    // Calculate time until end of business day
    const endOfDay = new Date(current);
    endOfDay.setUTCHours(BUSINESS_HOURS.END, 0, 0, 0);

    // Calculate hours to add
    const timeUntilEnd = Math.min(end.getTime(), endOfDay.getTime()) - current.getTime();
    const hoursToAdd = timeUntilEnd / 3600000;

    elapsed += hoursToAdd;
    current = new Date(Math.min(end.getTime(), endOfDay.getTime()));

    // Move to next day if needed
    if (current < end && current.getTime() === endOfDay.getTime()) {
      current.setUTCDate(current.getUTCDate() + 1);
      current.setUTCHours(BUSINESS_HOURS.START, 0, 0, 0);
    }
  }

  return elapsed;
}