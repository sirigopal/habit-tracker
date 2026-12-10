const Habit = require('../models/Habit');
const CheckIn = require('../models/CheckIn');
const {
  MONTH_NAMES,
  formatLocalDate,
  getDayLabel,
  getDayOfWeek,
  getLastNDays,
  getMonthBounds,
  parseDateUTCNoon,
  resolveReferenceDate,
} = require('../utils/dateUtils');
const { computeHabitStats } = require('../utils/streakUtils');

// GET /api/analytics
const getAnalytics = async (req, res, next) => {
  try {
    const referenceDate = resolveReferenceDate(req.query.date);
    const requestedDays = parseInt(req.query.days, 10);
    const rangeDays = [7, 30, 90].includes(requestedDays) ? requestedDays : 30;

    const [habits, checkIns] = await Promise.all([
      Habit.find().sort({ createdAt: -1 }).lean(),
      CheckIn.find({ completed: true }).lean(),
    ]);

    // Group check-ins by habitId and by date
    const checkInsByHabit = new Map();
    const checkInsByDate = new Map();

    for (const ci of checkIns) {
      const hKey = String(ci.habitId);
      if (!checkInsByHabit.has(hKey)) checkInsByHabit.set(hKey, []);
      checkInsByHabit.get(hKey).push(ci);

      if (!checkInsByDate.has(ci.date)) checkInsByDate.set(ci.date, new Set());
      checkInsByDate.get(ci.date).add(hKey);
    }

    const habitStats = habits.map((habit) =>
      computeHabitStats(
        habit,
        checkInsByHabit.get(String(habit._id)) || [],
        referenceDate
      )
    );

    const totalHabits = habitStats.length;
    const completedToday = habitStats.filter((h) => h.completedToday).length;
    const pendingToday = Math.max(0, totalHabits - completedToday);
    const todayCompletionRate =
      totalHabits > 0 ? Math.round((completedToday / totalHabits) * 100) : 0;

    const bestCurrentStreak = habitStats.reduce(
      (max, h) => Math.max(max, h.currentStreak),
      0
    );
    const bestLongestStreak = habitStats.reduce(
      (max, h) => Math.max(max, h.longestStreak),
      0
    );

    const overallConsistency =
      totalHabits > 0
        ? Math.round(
            habitStats.reduce((sum, h) => sum + h.completionRate, 0) / totalHabits
          )
        : 0;

    // Helper to compute daily stats for a date string
    const buildDayMetric = (dateStr) => {
      const dayOfWeek = getDayOfWeek(dateStr);
      const activeHabitsOnDay = habits.filter((h) => {
        const createdStr = h.createdAt
          ? formatLocalDate(new Date(h.createdAt))
          : referenceDate;
        const hasCheckInBeforeOrOn = (checkInsByHabit.get(String(h._id)) || []).some(
          (c) => c.date <= dateStr
        );
        return createdStr <= dateStr || hasCheckInBeforeOrOn;
      });

      const scheduledHabits = activeHabitsOnDay.filter((h) => {
        const targets = h.targetDays?.length ? h.targetDays : [0, 1, 2, 3, 4, 5, 6];
        return targets.includes(dayOfWeek);
      });

      const completedSet = checkInsByDate.get(dateStr) || new Set();
      const completedCount = completedSet.size;
      const totalTarget = Math.max(scheduledHabits.length, completedCount);
      const rate =
        totalTarget > 0
          ? Math.min(100, Math.round((completedCount / totalTarget) * 100))
          : 0;

      const dt = parseDateUTCNoon(dateStr);
      const label = `${MONTH_NAMES[dt.getUTCMonth()]} ${dt.getUTCDate()}`;

      return {
        date: dateStr,
        day: getDayLabel(dateStr),
        label,
        completed: completedCount,
        scheduled: scheduledHabits.length,
        totalHabits,
        rate,
      };
    };

    // Weekly chart (last 7 days)
    const last7Dates = getLastNDays(referenceDate, 7);
    const weeklyChart = last7Dates.map(buildDayMetric);

    // Daily trend (last rangeDays)
    const rangeDates = getLastNDays(referenceDate, rangeDays);
    const dailyTrend = rangeDates.map(buildDayMetric);

    // Monthly chart (last 6 months including current month)
    const refDt = parseDateUTCNoon(referenceDate);
    const refYear = refDt.getUTCFullYear();
    const refMonth = refDt.getUTCMonth(); // 0..11
    const monthlyChart = [];

    for (let offset = 5; offset >= 0; offset -= 1) {
      const mDate = new Date(Date.UTC(refYear, refMonth - offset, 1, 12, 0, 0));
      const y = mDate.getUTCFullYear();
      const m = mDate.getUTCMonth();
      const monthStr = `${y}-${String(m + 1).padStart(2, '0')}`;
      const bounds = getMonthBounds(monthStr);
      const monthEnd =
        bounds.endDate > referenceDate ? referenceDate : bounds.endDate;

      let completedInMonth = 0;
      for (const ci of checkIns) {
        if (ci.date >= bounds.startDate && ci.date <= monthEnd) {
          completedInMonth += 1;
        }
      }

      // Calculate days in month up to monthEnd
      const startDay = parseDateUTCNoon(bounds.startDate);
      const endDay = parseDateUTCNoon(monthEnd);
      const daysElapsed =
        endDay >= startDay
          ? Math.floor((endDay - startDay) / (1000 * 60 * 60 * 24)) + 1
          : 0;

      const expected = totalHabits * daysElapsed;
      const rate =
        expected > 0
          ? Math.min(100, Math.round((completedInMonth / expected) * 100))
          : 0;

      monthlyChart.push({
        month: monthStr,
        label: `${MONTH_NAMES[m]} ${String(y).slice(-2)}`,
        completed: completedInMonth,
        expected,
        rate,
      });
    }

    // Category breakdown
    const categoryMap = new Map();
    for (const h of habitStats) {
      if (!categoryMap.has(h.category)) {
        categoryMap.set(h.category, {
          category: h.category,
          habitCount: 0,
          totalCompletions: 0,
          rateSum: 0,
        });
      }
      const entry = categoryMap.get(h.category);
      entry.habitCount += 1;
      entry.totalCompletions += h.totalCompletions;
      entry.rateSum += h.completionRate;
    }

    const categoryStats = Array.from(categoryMap.values()).map((c) => ({
      category: c.category,
      habitCount: c.habitCount,
      totalCompletions: c.totalCompletions,
      completionRate: Math.round(c.rateSum / c.habitCount),
    }));

    const habitPerformance = [...habitStats].sort(
      (a, b) => b.completionRate - a.completionRate || b.currentStreak - a.currentStreak
    );

    res.json({
      success: true,
      referenceDate,
      rangeDays,
      summary: {
        totalHabits,
        completedToday,
        pendingToday,
        todayCompletionRate,
        overallConsistency,
        totalCheckIns: checkIns.length,
        bestCurrentStreak,
        bestLongestStreak,
      },
      weeklyChart,
      dailyTrend,
      monthlyChart,
      categoryStats,
      habitPerformance,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAnalytics,
};
