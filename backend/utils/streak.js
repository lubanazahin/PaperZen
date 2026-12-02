import { DateTime } from "luxon";

/**
 * Calculates completion percentage (0-100).
 * @param {number} doneDays
 * @param {number} totalDays
 * @returns {number}
 */
export const calculatePercent = (doneDays, totalDays) => {
  if (!totalDays || totalDays <= 0) return 0;
  return Math.min(100, Math.round((doneDays / totalDays) * 100));
};

/**
 * Pure function to calculate consecutive daily study streak.
 * Counts backwards from today (or yesterday if today isn't done yet).
 *
 * @param {Array<Date|string>} doneDates
 * @param {string} timezone
 * @param {Date} referenceDate
 * @returns {number}
 */
export const calculateStreak = (
  doneDates,
  timezone = "Asia/Dhaka",
  referenceDate = new Date()
) => {
  if (!Array.isArray(doneDates) || doneDates.length === 0) return 0;

  const uniqueDayKeys = new Set(
    doneDates
      .filter(Boolean)
      .map((d) =>
        DateTime.fromJSDate(new Date(d), { zone: timezone }).toISODate()
      )
      .filter(Boolean)
  );

  if (uniqueDayKeys.size === 0) return 0;

  const today = DateTime.fromJSDate(new Date(referenceDate), {
    zone: timezone,
  }).startOf("day");
  const todayKey = today.toISODate();
  const yesterdayKey = today.minus({ days: 1 }).toISODate();

  // Streak is active only if user studied today or yesterday
  let cursor = null;
  if (uniqueDayKeys.has(todayKey)) {
    cursor = today;
  } else if (uniqueDayKeys.has(yesterdayKey)) {
    cursor = today.minus({ days: 1 });
  } else {
    return 0;
  }

  let streak = 0;
  while (uniqueDayKeys.has(cursor.toISODate())) {
    streak += 1;
    cursor = cursor.minus({ days: 1 });
  }

  return streak;
};
