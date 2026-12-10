import { NavLink } from 'react-router-dom';
import {
  BarChart3,
  CalendarDays,
  CheckSquare,
  Flame,
  LayoutDashboard,
  Moon,
  Sun,
  X,
} from 'lucide-react';
import { useTheme } from '../hooks/useTheme';
import { useHabits } from '../hooks/useHabits';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/habits', label: 'My Habits', icon: CheckSquare },
  { to: '/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
];

export default function Sidebar({ isOpen, onClose }) {
  const { theme, toggleTheme } = useTheme();
  const { habits, analytics, apiStatus } = useHabits();

  const bestStreak = analytics?.summary?.bestCurrentStreak || 0;
  const completedToday = habits.filter((h) => h.completedToday).length;

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-68 flex-col border-r border-slate-200/80 bg-white transition-transform duration-200 ease-out dark:border-slate-800/80 dark:bg-slate-900 lg:static lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        style={{ width: '16.5rem' }}
      >
        {/* Brand */}
        <div className="flex h-16 items-center justify-between border-b border-slate-100 px-5 dark:border-slate-800/80">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 text-white shadow-sm">
              <svg
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M20 6L9 17l-5-5" />
              </svg>
            </div>
            <div>
              <span className="block text-base font-bold tracking-tight text-slate-900 dark:text-white">
                HabitFlow
              </span>
              <span className="block text-[11px] font-medium text-slate-400 dark:text-slate-500">
                Daily Goal Tracker
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-300 lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1 px-3 py-5">
          <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Workspace
          </p>
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={onClose}
              className={({ isActive }) =>
                `group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-700 shadow-sm dark:bg-indigo-500/15 dark:text-indigo-300'
                    : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`h-4.5 w-4.5 transition-colors ${
                      isActive
                        ? 'text-indigo-600 dark:text-indigo-400'
                        : 'text-slate-400 group-hover:text-slate-600 dark:text-slate-500 dark:group-hover:text-slate-300'
                    }`}
                  />
                  <span>{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Bottom Status & Theme Switcher */}
        <div className="space-y-3 border-t border-slate-100 p-4 dark:border-slate-800/80">
          {/* Streak Quick Card */}
          <div className="rounded-2xl bg-gradient-to-br from-indigo-50 via-white to-cyan-50 p-3.5 ring-1 ring-indigo-100 dark:from-indigo-950/40 dark:via-slate-900 dark:to-cyan-950/30 dark:ring-indigo-900/40">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400">
                  <Flame className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Top Streak
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {completedToday}/{habits.length} done today
                  </p>
                </div>
              </div>
              <span className="tabular-nums text-lg font-bold text-indigo-600 dark:text-indigo-400">
                {bestStreak}d
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            {/* API Connection Indicator */}
            <div className="flex items-center gap-2 px-1">
              <span
                className={`h-2 w-2 rounded-full ${
                  apiStatus === 'connected'
                    ? 'bg-emerald-500'
                    : apiStatus === 'checking'
                    ? 'animate-pulse bg-amber-400'
                    : 'bg-rose-500'
                }`}
              />
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {apiStatus === 'connected'
                  ? 'Synced'
                  : apiStatus === 'checking'
                  ? 'Connecting...'
                  : 'Offline'}
              </span>
            </div>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              aria-label="Toggle color theme"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="h-3.5 w-3.5 text-amber-400" />
                  <span>Light</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5 text-indigo-500" />
                  <span>Dark</span>
                </>
              )}
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
