import { createContext, useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { analyticsApi, checkInsApi, habitsApi, healthApi } from '../services/api';
import { getTodayDateString } from '../utils/dateUtils';

export const HabitContext = createContext(null);

export function HabitProvider({ children }) {
  const [habits, setHabits] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [analyticsDays, setAnalyticsDays] = useState(30);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [apiStatus, setApiStatus] = useState('checking');
  const [pendingIds, setPendingIds] = useState(new Set());

  const fetchData = useCallback(
    async ({ showLoader = false, days = analyticsDays } = {}) => {
      if (showLoader) setLoading(true);
      setError(null);

      const today = getTodayDateString();
      try {
        const [habitsRes, analyticsRes] = await Promise.all([
          habitsApi.getAll({ date: today }),
          analyticsApi.get({ date: today, days }),
        ]);

        setHabits(habitsRes.habits || []);
        setAnalytics(analyticsRes);
        setApiStatus('connected');
      } catch (err) {
        setError(err.message);
        setApiStatus('error');
        if (!showLoader) {
          toast.error(err.message);
        }
      } finally {
        setLoading(false);
      }
    },
    [analyticsDays]
  );

  const refreshAnalyticsOnly = useCallback(
    async (days = analyticsDays) => {
      try {
        const today = getTodayDateString();
        const res = await analyticsApi.get({ date: today, days });
        setAnalytics(res);
        setApiStatus('connected');
      } catch {
        // Keep current optimistic state if silent refresh fails
      }
    },
    [analyticsDays]
  );

  useEffect(() => {
    healthApi
      .check()
      .then(() => setApiStatus('connected'))
      .catch(() => setApiStatus('error'));
    fetchData({ showLoader: true });
  }, [fetchData]);

  const changeAnalyticsRange = useCallback(
    async (days) => {
      setAnalyticsDays(days);
      await refreshAnalyticsOnly(days);
    },
    [refreshAnalyticsOnly]
  );

  const createHabit = useCallback(
    async (payload) => {
      const today = getTodayDateString();
      const res = await habitsApi.create(payload);
      const created = res.habit;
      setHabits((prev) => [created, ...prev]);
      toast.success(`"${created.name}" added to your habits`);
      await refreshAnalyticsOnly();
      // Ensure consistency if referenceDate differs
      if (!created.weeklyProgress) {
        await fetchData({ showLoader: false });
      }
      void today;
      return created;
    },
    [fetchData, refreshAnalyticsOnly]
  );

  const updateHabit = useCallback(
    async (id, payload) => {
      const previousHabits = habits;
      setHabits((prev) =>
        prev.map((h) => (h._id === id ? { ...h, ...payload } : h))
      );

      try {
        const res = await habitsApi.update(id, payload);
        setHabits((prev) =>
          prev.map((h) => (h._id === id ? res.habit : h))
        );
        toast.success(`Updated "${res.habit.name}"`);
        await refreshAnalyticsOnly();
        return res.habit;
      } catch (err) {
        setHabits(previousHabits);
        toast.error(err.message);
        throw err;
      }
    },
    [habits, refreshAnalyticsOnly]
  );

  const deleteHabit = useCallback(
    async (id) => {
      const target = habits.find((h) => h._id === id);
      const previousHabits = habits;
      setHabits((prev) => prev.filter((h) => h._id !== id));

      try {
        await habitsApi.remove(id);
        toast.success(
          target ? `Deleted "${target.name}"` : 'Habit deleted'
        );
        await refreshAnalyticsOnly();
      } catch (err) {
        setHabits(previousHabits);
        toast.error(err.message);
        throw err;
      }
    },
    [habits, refreshAnalyticsOnly]
  );

  /**
   * Optimistically toggles a habit check-in for a given date (defaults to today)
   * and rolls back on failure.
   */
  const toggleCheckIn = useCallback(
    async (habitId, dateStr = getTodayDateString(), currentlyCompleted) => {
      const today = getTodayDateString();
      const habit = habits.find((h) => h._id === habitId);
      const isCompleted =
        typeof currentlyCompleted === 'boolean'
          ? currentlyCompleted
          : dateStr === today
          ? Boolean(habit?.completedToday)
          : Boolean(
              habit?.weeklyProgress?.find((d) => d.date === dateStr)?.completed
            );

      const nextCompleted = !isCompleted;
      const prevHabits = habits;
      const prevAnalytics = analytics;

      setPendingIds((prev) => new Set(prev).add(habitId));

      // Optimistic update on habits list
      setHabits((prev) =>
        prev.map((h) => {
          if (h._id !== habitId) return h;

          const delta = nextCompleted ? 1 : -1;
          const updatedWeekly = (h.weeklyProgress || []).map((dayItem) =>
            dayItem.date === dateStr
              ? { ...dayItem, completed: nextCompleted }
              : dayItem
          );

          const nextStreak =
            dateStr === today
              ? Math.max(0, (h.currentStreak || 0) + delta)
              : h.currentStreak;

          return {
            ...h,
            completedToday: dateStr === today ? nextCompleted : h.completedToday,
            currentStreak: nextStreak,
            longestStreak: Math.max(h.longestStreak || 0, nextStreak),
            totalCompletions: Math.max(0, (h.totalCompletions || 0) + delta),
            weeklyProgress: updatedWeekly,
          };
        })
      );

      // Optimistic update on analytics summary & weeklyChart
      if (analytics) {
        setAnalytics((prev) => {
          if (!prev) return prev;
          const delta = nextCompleted ? 1 : -1;
          const nextCompletedToday =
            dateStr === today
              ? Math.max(0, Math.min(prev.summary.totalHabits, prev.summary.completedToday + delta))
              : prev.summary.completedToday;
          const total = prev.summary.totalHabits;
          const nextPending = Math.max(0, total - nextCompletedToday);
          const nextRate = total > 0 ? Math.round((nextCompletedToday / total) * 100) : 0;

          const nextWeeklyChart = (prev.weeklyChart || []).map((item) => {
            if (item.date !== dateStr) return item;
            const nextCount = Math.max(0, item.completed + delta);
            const denom = Math.max(item.scheduled || total, nextCount);
            return {
              ...item,
              completed: nextCount,
              rate: denom > 0 ? Math.min(100, Math.round((nextCount / denom) * 100)) : 0,
            };
          });

          return {
            ...prev,
            summary: {
              ...prev.summary,
              completedToday: nextCompletedToday,
              pendingToday: nextPending,
              todayCompletionRate: nextRate,
              totalCheckIns: Math.max(0, (prev.summary.totalCheckIns || 0) + delta),
            },
            weeklyChart: nextWeeklyChart,
          };
        });
      }

      try {
        const res = nextCompleted
          ? await checkInsApi.create(habitId, dateStr, today)
          : await checkInsApi.remove(habitId, dateStr, today);

        if (res.habit) {
          setHabits((prev) =>
            prev.map((h) => (h._id === habitId ? res.habit : h))
          );
        }

        toast.success(
          nextCompleted
            ? `${habit ? habit.name : 'Habit'} completed!`
            : `Unmarked ${habit ? habit.name : 'habit'}`,
          { id: `checkin-${habitId}-${dateStr}` }
        );

        await refreshAnalyticsOnly();
        return nextCompleted;
      } catch (err) {
        // Rollback optimistic update on failure
        setHabits(prevHabits);
        setAnalytics(prevAnalytics);
        toast.error(err.message || 'Failed to update check-in');
        throw err;
      } finally {
        setPendingIds((prev) => {
          const next = new Set(prev);
          next.delete(habitId);
          return next;
        });
      }
    },
    [analytics, habits, refreshAnalyticsOnly]
  );

  return (
    <HabitContext.Provider
      value={{
        habits,
        analytics,
        analyticsDays,
        loading,
        error,
        apiStatus,
        pendingIds,
        fetchData,
        changeAnalyticsRange,
        createHabit,
        updateHabit,
        deleteHabit,
        toggleCheckIn,
      }}
    >
      {children}
    </HabitContext.Provider>
  );
}
