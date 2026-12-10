import { Check, Flame, Pencil, Trash2, Trophy } from 'lucide-react';
import { CATEGORY_STYLES } from '../utils/constants';
import { formatTargetDaysLabel } from '../utils/dateUtils';
import WeeklyStreakBars from './WeeklyStreakBars';

export default function HabitCard({
  habit,
  onToggle,
  onEdit,
  onDelete,
  isPending = false,
  showDescription = true,
}) {
  const categoryStyle =
    CATEGORY_STYLES[habit.category] || CATEGORY_STYLES.Personal;
  const completed = Boolean(habit.completedToday);
  const accentColor = habit.color || '#6366f1';

  return (
    <div
      className={`group relative overflow-hidden rounded-2xl border bg-white p-5 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card-hover dark:bg-slate-900 ${
        completed
          ? 'border-emerald-200/80 dark:border-emerald-900/50'
          : 'border-slate-200/80 dark:border-slate-800/80'
      }`}
    >
      {/* Left color accent strip */}
      <div
        className="absolute inset-y-0 left-0 w-1.5"
        style={{ backgroundColor: accentColor }}
      />

      <div className="flex items-start justify-between gap-3 pl-2">
        <div className="flex items-start gap-3.5 min-w-0">
          {/* Interactive Completion Checkbox */}
          <button
            type="button"
            disabled={isPending}
            onClick={() => onToggle(habit._id)}
            aria-label={
              completed
                ? `Mark "${habit.name}" incomplete`
                : `Mark "${habit.name}" complete`
            }
            className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border-2 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 ${
              completed
                ? 'border-transparent text-white shadow-sm scale-100'
                : 'border-slate-300 bg-white text-transparent hover:border-indigo-400 dark:border-slate-600 dark:bg-slate-800 dark:hover:border-indigo-400'
            } ${isPending ? 'opacity-70' : 'active:scale-90'}`}
            style={completed ? { backgroundColor: accentColor } : undefined}
          >
            <Check className="h-4 w-4 stroke-[3]" />
          </button>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3
                className={`truncate text-base font-semibold transition-colors ${
                  completed
                    ? 'text-slate-500 line-through decoration-slate-300 dark:text-slate-400 dark:decoration-slate-600'
                    : 'text-slate-900 dark:text-white'
                }`}
              >
                {habit.name}
              </h3>
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${categoryStyle.badge}`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${categoryStyle.dot}`} />
                {habit.category}
              </span>
            </div>

            {showDescription && habit.description && (
              <p className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                {habit.description}
              </p>
            )}

            <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-medium capitalize">
                {habit.frequency} ·{' '}
                {formatTargetDaysLabel(habit.targetDays, habit.frequency)}
              </span>
              <span className="tabular-nums font-semibold text-slate-600 dark:text-slate-300">
                {habit.completionRate ?? 0}% consistency
              </span>
            </div>
          </div>
        </div>

        {/* Action buttons */}
        {(onEdit || onDelete) && (
          <div className="flex shrink-0 items-center gap-1 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100">
            {onEdit && (
              <button
                type="button"
                onClick={() => onEdit(habit)}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                aria-label={`Edit ${habit.name}`}
              >
                <Pencil className="h-4 w-4" />
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(habit)}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                aria-label={`Delete ${habit.name}`}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Streaks + 7-day Progress Strip */}
      <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-3.5 pl-2 dark:border-slate-800/80 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
            <Flame className="h-3.5 w-3.5 text-amber-500" />
            <span className="tabular-nums">{habit.currentStreak || 0}</span>
            <span className="font-normal">day streak</span>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            <Trophy className="h-3.5 w-3.5 text-indigo-500" />
            <span className="tabular-nums">Best {habit.longestStreak || 0}d</span>
          </div>
        </div>

        <div className="w-full sm:w-44">
          <WeeklyStreakBars
            weeklyProgress={habit.weeklyProgress}
            color={accentColor}
            compact
          />
        </div>
      </div>
    </div>
  );
}
