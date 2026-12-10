const {
  addDays,
  formatLocalDate,
  getDayLabel,
  getDayOfWeek,
  getLastNDays,
} = require('./dateUtils');

/**
 * Computes current streak, longest streak, weekly progress, and completion rate
 * for a habit based on actual check-in records.
 */
function computeHabitStats(habit, checkIns, referenceDateStr) {
  const targetDays =
    Array.isArray(habit.targetDays) && habit.targetDays.length > 0
      ? habit.targetDays
      : [0, 1, 2, 3, 4, 5, 6];
  const targetSet = new Set(targetDays);

  const completedDates = new Set();
  for (const ci of checkIns) {
    if (ci.completed !== false && ci.date <= referenceDateStr) {
      completedDates.add(ci.date);
    }
  }

  const createdStr = habit.createdAt
    ? formatLocalDate(new Date(habit.createdAt))
    : referenceDateStr;

  let earliestDate = createdStr < referenceDateStr ? createdStr : referenceDateStr;
  for (const d of completedDates) {
    if (d < earliestDate) {
      earliestDate = d;
    }
  }

  // 1. Current Streak
  // Active streak counts backwards from referenceDateStr.
  // If today is not yet completed, the streak stays alive through yesterday
  // (or earlier scheduled day) without breaking prematurely.
  let currentStreak = 0;
  let cursor = referenceDateStr;
  const minBound = addDays(earliestDate, -7);
  let guard = 0;

  while (cursor >= minBound && guard < 1500) {
    const isCompleted = completedDates.has(cursor);
    const isToday = cursor === referenceDateStr;
    const isScheduled = targetSet.has(getDayOfWeek(cursor));

    if (isCompleted) {
      currentStreak += 1;
    } else if (!isToday && isScheduled) {
      // Missed a scheduled day -> streak ends
      break;
    }
    // If today is pending or it's an unscheduled rest day, keep walking back
    cursor = addDays(cursor, -1);
    guard += 1;
  }

  // 2. Longest Streak
  let longestStreak = 0;
  let running = 0;
  let walk = earliestDate;
  guard = 0;

  while (walk <= referenceDateStr && guard < 1500) {
    const isCompleted = completedDates.has(walk);
    const isToday = walk === referenceDateStr;
    const isScheduled = targetSet.has(getDayOfWeek(walk));

    if (isCompleted) {
      running += 1;
      if (running > longestStreak) {
        longestStreak = running;
      }
    } else if (!isToday && isScheduled) {
      running = 0;
    }

    walk = addDays(walk, 1);
    guard += 1;
  }

  // Ensure longestStreak is never smaller than currentStreak
  if (currentStreak > longestStreak) {
    longestStreak = currentStreak;
  }

  // 3. Weekly Progress (last 7 days ending on referenceDateStr)
  const last7Days = getLastNDays(referenceDateStr, 7);
  const weeklyProgress = last7Days.map((date) => ({
    date,
    day: getDayLabel(date),
    completed: completedDates.has(date),
    scheduled: targetSet.has(getDayOfWeek(date)),
  }));

  // 4. 30-day (or since creation) completion rate
  const window30 = getLastNDays(referenceDateStr, 30);
  const relevantDays = window30.filter((d) => d >= earliestDate);
  let scheduledCount = 0;
  let completedScheduledCount = 0;

  for (const d of relevantDays) {
    if (targetSet.has(getDayOfWeek(d))) {
      scheduledCount += 1;
      if (completedDates.has(d)) {
        completedScheduledCount += 1;
      }
    }
  }

  const completionRate =
    scheduledCount > 0
      ? Math.round((completedScheduledCount / scheduledCount) * 100)
      : completedDates.has(referenceDateStr)
      ? 100
      : 0;

  const habitObj = typeof habit.toObject === 'function' ? habit.toObject() : { ...habit };

  return {
    ...habitObj,
    currentStreak,
    longestStreak,
    totalCompletions: completedDates.size,
    completedToday: completedDates.has(referenceDateStr),
    isScheduledToday: targetSet.has(getDayOfWeek(referenceDateStr)),
    completionRate,
    weeklyProgress,
  };
}

module.exports = {
  computeHabitStats,
};
