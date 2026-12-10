import { formatShortDate } from '../utils/dateUtils';

export default function WeeklyStreakBars({
  weeklyProgress = [],
  color = '#6366f1',
  compact = false,
}) {
  if (!weeklyProgress || weeklyProgress.length === 0) return null;

  return (
    <div className="flex items-center gap-1.5">
      {weeklyProgress.map((item) => {
        const titleText = `${formatShortDate(item.date)}: ${
          item.completed
            ? 'Completed'
            : item.scheduled
            ? 'Missed / Pending'
            : 'Rest day'
        }`;

        return (
          <div
            key={item.date}
            title={titleText}
            className="flex flex-1 flex-col items-center gap-1"
          >
            <div
              className={`w-full rounded-md transition-all duration-200 ${
                compact ? 'h-2.5' : 'h-6'
              } ${
                item.completed
                  ? 'shadow-sm'
                  : item.scheduled
                  ? 'bg-slate-100 dark:bg-slate-800'
                  : 'border border-dashed border-slate-200 bg-transparent dark:border-slate-700/70'
              }`}
              style={item.completed ? { backgroundColor: color } : undefined}
            />
            <span className="text-[10px] font-medium text-slate-400 dark:text-slate-500">
              {item.day.slice(0, 2)}
            </span>
          </div>
        );
      })}
    </div>
  );
}
