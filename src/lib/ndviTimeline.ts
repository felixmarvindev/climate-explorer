/**
 * NDVI timeline is capped at current month/year so GIBS tile requests
 * never use future dates (avoids 404s).
 */

export const NDVI_START_YEAR = 2025;

/** Current month (0–11) and year for "today". */
export function getCurrentTimeRange(): { month: number; year: number } {
  const now = new Date();
  return {
    month: now.getUTCMonth(),
    year: now.getUTCFullYear(),
  };
}

/** Max slider index: from Jan START_YEAR (0) through current month (inclusive). */
export function getMaxTimelineIndex(): number {
  const { month, year } = getCurrentTimeRange();
  return (year - NDVI_START_YEAR) * 12 + month;
}
