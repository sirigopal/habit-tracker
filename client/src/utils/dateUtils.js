export const WEEKDAYS = [
  { value: 0, short: 'Sun', single: 'S', label: 'Sunday' },
  { value: 1, short: 'Mon', single: 'M', label: 'Monday' },
  { value: 2, short: 'Tue', single: 'T', label: 'Tuesday' },
  { value: 3, short: 'Wed', single: 'W', label: 'Wednesday' },
  { value: 4, short: 'Thu', single: 'T', label: 'Thursday' },
  { value: 5, short: 'Fri', single: 'F', label: 'Friday' },
  { value: 6, short: 'Sat', single: 'S', label: 'Saturday' },
];

export function formatLocalDate(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayDateString() {
  return formatLocalDate(new Date());
}

export function parseDateString(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d, 12, 0, 0);
}

export function formatDisplayDate(dateStr) {
  const dt = dateStr ? parseDateString(dateStr) : new Date();
  return dt.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatShortDate(dateStr) {
  const dt = parseDateString(dateStr);
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function formatMonthYear(year, monthIndex) {
  return new Date(year, monthIndex, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
}

export function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function formatTargetDaysLabel(targetDays = [], frequency = 'daily') {
  if (frequency === 'daily' && targetDays.length === 7) return 'Every day';
  if (targetDays.length === 7) return 'Every day';
  const sorted = [...targetDays].sort((a, b) => a - b);
  if (JSON.stringify(sorted) === JSON.stringify([1, 2, 3, 4, 5])) {
    return 'Weekdays';
  }
  if (JSON.stringify(sorted) === JSON.stringify([0, 6])) {
    return 'Weekends';
  }
  return sorted
    .map((d) => WEEKDAYS.find((w) => w.value === d)?.short)
    .filter(Boolean)
    .join(', ');
}

/**
 * Generates calendar grid cells (Sunday-Saturday) for a given year & 0-based monthIndex.
 */
export function getMonthGrid(year, monthIndex) {
  const todayStr = getTodayDateString();
  const firstDay = new Date(year, monthIndex, 1);
  const startDow = firstDay.getDay(); // 0 = Sun
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();

  const totalCells = Math.ceil((startDow + daysInMonth) / 7) * 7;
  const cells = [];

  for (let i = 0; i < totalCells; i += 1) {
    const dayOffset = i - startDow + 1;
    const cellDate = new Date(year, monthIndex, dayOffset, 12, 0, 0);
    const dateStr = formatLocalDate(cellDate);
    const inCurrentMonth = cellDate.getMonth() === monthIndex;

    cells.push({
      date: dateStr,
      dayNumber: cellDate.getDate(),
      dayOfWeek: cellDate.getDay(),
      inCurrentMonth,
      isToday: dateStr === todayStr,
      isFuture: dateStr > todayStr,
    });
  }

  return cells;
}
