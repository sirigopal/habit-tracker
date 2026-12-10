const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const MONTH_REGEX = /^\d{4}-\d{2}$/;

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * Formats a Date object into YYYY-MM-DD using local calendar fields.
 */
function formatLocalDate(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Validates that a string is a real YYYY-MM-DD calendar date.
 */
function isValidDateString(dateStr) {
  if (typeof dateStr !== 'string' || !DATE_REGEX.test(dateStr)) {
    return false;
  }
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

/**
 * Parses YYYY-MM-DD into a UTC noon Date to avoid DST / timezone drift.
 */
function parseDateUTCNoon(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
}

/**
 * Formats a UTC noon Date back into YYYY-MM-DD.
 */
function formatUTCDate(dt) {
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Adds delta days to a YYYY-MM-DD string.
 */
function addDays(dateStr, delta) {
  const dt = parseDateUTCNoon(dateStr);
  dt.setUTCDate(dt.getUTCDate() + delta);
  return formatUTCDate(dt);
}

/**
 * Returns day of week (0 = Sun .. 6 = Sat) for YYYY-MM-DD.
 */
function getDayOfWeek(dateStr) {
  return parseDateUTCNoon(dateStr).getUTCDay();
}

/**
 * Returns short day name (Sun..Sat) for YYYY-MM-DD.
 */
function getDayLabel(dateStr) {
  return DAY_NAMES[getDayOfWeek(dateStr)];
}

/**
 * Returns inclusive array of YYYY-MM-DD strings between start and end.
 */
function getDateRange(startDateStr, endDateStr) {
  const dates = [];
  let cursor = startDateStr;
  let guard = 0;
  while (cursor <= endDateStr && guard < 1500) {
    dates.push(cursor);
    cursor = addDays(cursor, 1);
    guard += 1;
  }
  return dates;
}

/**
 * Returns an array of the last N days ending at endDateStr (chronological).
 */
function getLastNDays(endDateStr, n) {
  const start = addDays(endDateStr, -(n - 1));
  return getDateRange(start, endDateStr);
}

/**
 * Given YYYY-MM, returns { startDate, endDate }.
 */
function getMonthBounds(monthStr) {
  if (typeof monthStr !== 'string' || !MONTH_REGEX.test(monthStr)) {
    return null;
  }
  const [y, m] = monthStr.split('-').map(Number);
  if (m < 1 || m > 12) return null;
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const mm = String(m).padStart(2, '0');
  return {
    startDate: `${y}-${mm}-01`,
    endDate: `${y}-${mm}-${String(lastDay).padStart(2, '0')}`,
  };
}

/**
 * Resolves a reference date string or defaults to today's local date.
 */
function resolveReferenceDate(dateParam) {
  if (dateParam && isValidDateString(dateParam)) {
    return dateParam;
  }
  return formatLocalDate(new Date());
}

module.exports = {
  DAY_NAMES,
  MONTH_NAMES,
  formatLocalDate,
  isValidDateString,
  parseDateUTCNoon,
  formatUTCDate,
  addDays,
  getDayOfWeek,
  getDayLabel,
  getDateRange,
  getLastNDays,
  getMonthBounds,
  resolveReferenceDate,
};
