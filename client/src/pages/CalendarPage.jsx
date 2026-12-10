import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Calendar as CalendarIcon,
  Check,
  ChevronLeft,
  ChevronRight,
  Loader2,
  XCircle,
} from 'lucide-react';
import { checkInsApi } from '../services/api';
import { useHabits } from '../hooks/useHabits';
import {
  WEEKDAYS,
  formatDisplayDate,
  formatMonthYear,
  getMonthGrid,
  getTodayDateString,
} from '../utils/dateUtils';
import { CATEGORY_STYLES } from '../utils/constants';
import ErrorBanner from '../components/ErrorBanner';

export default function CalendarPage() {
  const { habits, pendingIds, toggleCheckIn } = useHabits();
  const todayStr = getTodayDateString();
  const now = new Date();

  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth()); // 0..11
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [habitFilter, setHabitFilter] = useState('all');

  const [monthCheckIns, setMonthCheckIns] = useState([]);
  const [loadingMonth, setLoadingMonth] = useState(true);
  const [monthError, setMonthError] = useState(null);

  const monthKey = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}`;

  const loadMonthCheckIns = useCallback(async () => {
    setLoadingMonth(true);
    setMonthError(null);
    try {
      const res = await checkInsApi.getAll({ month: monthKey });
      setMonthCheckIns(res.checkIns || []);
    } catch (err) {
      setMonthError(err.message);
    } finally {
      setLoadingMonth(false);
    }
  }, [monthKey]);

  useEffect(() => {
    loadMonthCheckIns();
  }, [loadMonthCheckIns]);

  const gridCells = useMemo(
    () => getMonthGrid(viewYear, viewMonth),
    [viewYear, viewMonth]
  );

  // Map date -> Set of completed habitIds
  const completedMapByDate = useMemo(() => {
    const map = new Map();
    for (const ci of monthCheckIns) {
      const hid = typeof ci.habitId === 'object' ? ci.habitId?._id : ci.habitId;
      if (!hid) continue;
      if (habitFilter !== 'all' && hid !== habitFilter) continue;
      if (!map.has(ci.date)) map.set(ci.date, new Set());
      map.get(ci.date).add(hid);
    }
    return map;
  }, [monthCheckIns, habitFilter]);

  const relevantHabits = useMemo(() => {
    if (habitFilter === 'all') return habits;
    return habits.filter((h) => h._id === habitFilter);
  }, [habits, habitFilter]);

  const goToPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goToNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const goToToday = () => {
    const d = new Date();
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
    setSelectedDate(todayStr);
  };

  const handleToggleDateHabit = async (habitId, dateStr, isCompleted) => {
    await toggleCheckIn(habitId, dateStr, isCompleted);
    await loadMonthCheckIns();
  };

  const selectedCompletedSet = completedMapByDate.get(selectedDate) || new Set();
  const selectedIsFuture = selectedDate > todayStr;

  return (
    <div className="space-y-6">
      {monthError && (
        <ErrorBanner message={monthError} onRetry={loadMonthCheckIns} />
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Calendar Grid Card */}
        <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-card dark:border-slate-800/80 dark:bg-slate-900 sm:p-6 xl:col-span-8">
          {/* Controls */}
          <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={goToPrevMonth}
                className="rounded-xl border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                aria-label="Previous month"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <h2 className="min-w-[165px] text-center text-base font-bold text-slate-900 dark:text-white sm:text-lg">
                {formatMonthYear(viewYear, viewMonth)}
              </h2>
              <button
                type="button"
                onClick={goToNextMonth}
                className="rounded-xl border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                aria-label="Next month"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={goToToday}
                className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Today
              </button>
            </div>

            <div className="flex items-center gap-2">
              {loadingMonth && (
                <Loader2 className="h-4 w-4 animate-spin text-indigo-500" />
              )}
              <select
                value={habitFilter}
                onChange={(e) => setHabitFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                aria-label="Filter calendar by habit"
              >
                <option value="all">All Habits ({habits.length})</option>
                {habits.map((h) => (
                  <option key={h._id} value={h._id}>
                    {h.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Weekday Headers */}
          <div className="mt-5 grid grid-cols-7 gap-2 text-center">
            {WEEKDAYS.map((w) => (
              <div
                key={w.value}
                className="py-1 text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500"
              >
                {w.short}
              </div>
            ))}
          </div>

          {/* Days Grid */}
          <div className="mt-2 grid grid-cols-7 gap-2">
            {gridCells.map((cell) => {
              const completedSet = completedMapByDate.get(cell.date);
              const completedCount = completedSet ? completedSet.size : 0;
              const totalCount = relevantHabits.length;
              const ratio = totalCount > 0 ? completedCount / totalCount : 0;
              const isSelected = cell.date === selectedDate;

              let cellTone =
                'bg-slate-50 text-slate-700 hover:bg-slate-100 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:bg-slate-800';
              if (!cell.inCurrentMonth) {
                cellTone =
                  'bg-transparent text-slate-300 dark:text-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/30';
              } else if (cell.isFuture) {
                cellTone =
                  'bg-slate-50/50 text-slate-400 dark:bg-slate-800/30 dark:text-slate-600';
              } else if (totalCount > 0 && ratio >= 1) {
                cellTone =
                  'bg-emerald-500 text-white shadow-sm hover:bg-emerald-600 dark:bg-emerald-500/90';
              } else if (completedCount > 0) {
                cellTone =
                  'bg-indigo-100 text-indigo-800 hover:bg-indigo-200/80 dark:bg-indigo-500/25 dark:text-indigo-200';
              } else if (totalCount > 0) {
                cellTone =
                  'bg-rose-50/90 text-rose-700 hover:bg-rose-100 dark:bg-rose-950/40 dark:text-rose-300';
              }

              return (
                <button
                  key={cell.date}
                  type="button"
                  onClick={() => setSelectedDate(cell.date)}
                  className={`relative flex h-14 flex-col items-center justify-center rounded-2xl p-1 text-xs font-semibold transition sm:h-16 ${cellTone} ${
                    isSelected
                      ? 'ring-2 ring-indigo-600 ring-offset-2 dark:ring-indigo-400 dark:ring-offset-slate-900'
                      : ''
                  } ${
                    cell.isToday && !isSelected
                      ? 'ring-2 ring-cyan-500/70'
                      : ''
                  }`}
                >
                  <span className="tabular-nums text-sm">{cell.dayNumber}</span>
                  {cell.inCurrentMonth && !cell.isFuture && totalCount > 0 && (
                    <span className="tabular-nums mt-0.5 text-[10px] opacity-85">
                      {completedCount}/{totalCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Heatmap Legend */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded bg-emerald-500" />
                All Completed
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded bg-indigo-200 dark:bg-indigo-500/40" />
                Partial
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded bg-rose-100 dark:bg-rose-950/60" />
                Missed
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded border border-cyan-500" />
                Today
              </span>
            </div>
            <span>Click any date to inspect or update check-ins</span>
          </div>
        </section>

        {/* Selected Day Historical Checklist */}
        <aside className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-card dark:border-slate-800/80 dark:bg-slate-900 sm:p-6 xl:col-span-4">
          <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                <CalendarIcon className="h-3.5 w-3.5" />
                <span>Selected Day</span>
              </div>
              <h3 className="mt-1 text-base font-bold text-slate-900 dark:text-white">
                {formatDisplayDate(selectedDate)}
              </h3>
            </div>
            <span className="tabular-nums rounded-xl bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
              {selectedCompletedSet.size}/{relevantHabits.length}
            </span>
          </div>

          {relevantHabits.length === 0 ? (
            <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
              No habits found to display for this date.
            </p>
          ) : (
            <div className="mt-4 space-y-2.5">
              {relevantHabits.map((habit) => {
                const isCompleted = selectedCompletedSet.has(habit._id);
                const catStyle =
                  CATEGORY_STYLES[habit.category] || CATEGORY_STYLES.Personal;
                const isBusy = pendingIds.has(habit._id);

                return (
                  <button
                    key={habit._id}
                    type="button"
                    disabled={selectedIsFuture || isBusy}
                    onClick={() =>
                      handleToggleDateHabit(habit._id, selectedDate, isCompleted)
                    }
                    className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-3.5 text-left transition ${
                      isCompleted
                        ? 'border-emerald-200 bg-emerald-50/60 dark:border-emerald-900/50 dark:bg-emerald-950/20'
                        : 'border-slate-200/80 bg-slate-50/70 hover:bg-slate-100/80 dark:border-slate-800 dark:bg-slate-800/40 dark:hover:bg-slate-800'
                    } ${selectedIsFuture ? 'cursor-not-allowed opacity-60' : ''}`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition ${
                          isCompleted
                            ? 'border-transparent text-white'
                            : 'border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-800'
                        }`}
                        style={
                          isCompleted
                            ? { backgroundColor: habit.color || '#10b981' }
                            : undefined
                        }
                      >
                        {isCompleted ? (
                          <Check className="h-3.5 w-3.5 stroke-[3]" />
                        ) : !selectedIsFuture ? (
                          <XCircle className="h-3.5 w-3.5 text-slate-300 dark:text-slate-600" />
                        ) : null}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                          {habit.name}
                        </p>
                        <span
                          className={`mt-1 inline-block rounded-full border px-2 py-0.5 text-[10px] font-medium ${catStyle.badge}`}
                        >
                          {habit.category}
                        </span>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 text-[11px] font-semibold ${
                        isCompleted
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : selectedIsFuture
                          ? 'text-slate-400'
                          : 'text-rose-500 dark:text-rose-400'
                      }`}
                    >
                      {isCompleted
                        ? 'Completed'
                        : selectedIsFuture
                        ? 'Upcoming'
                        : 'Missed'}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {selectedIsFuture && (
            <p className="mt-4 rounded-xl bg-slate-100 px-3 py-2 text-xs text-slate-500 dark:bg-slate-800 dark:text-slate-400">
              Future dates cannot be checked in ahead of time.
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}
