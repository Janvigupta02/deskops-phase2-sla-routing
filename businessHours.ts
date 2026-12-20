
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
      result.setUTCHours(9, 0, 0, 0);
      continue;
    }

    // Move start time to business opening
    if (result.getUTCHours() < 9) {
      result.setUTCHours(9, 0, 0, 0);
    }

    // Move to next working day after closing
    if (
      result.getUTCHours() >= 17
    ) {
      result.setUTCDate(result.getUTCDate() + 1);
      result.setUTCHours(9, 0, 0, 0);
      continue;
    }

    const closingTime = new Date(result);
    closingTime.setUTCHours(17, 0, 0, 0);

    const availableHours =
      (closingTime.getTime() - result.getTime()) / 3600000;

    const usedHours = Math.min(remaining, availableHours);

    result.setTime(result.getTime() + usedHours * 3600000);
    remaining -= usedHours;
  }

  return result;
}
