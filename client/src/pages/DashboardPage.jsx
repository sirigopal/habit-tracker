import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Flame,
  ListChecks,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useHabits } from '../hooks/useHabits';
import { formatDisplayDate, getGreeting, getTodayDateString } from '../utils/dateUtils';
import StatCard from '../components/StatCard';
import ProgressRing from '../components/ProgressRing';
import HabitCard from '../components/HabitCard';
import EmptyState from '../components/EmptyState';
import LoadingSkeleton from '../components/LoadingSkeleton';
import ErrorBanner from '../components/ErrorBanner';

export default function DashboardPage({ onNewHabit, onEditHabit, onDeleteHabit }) {
  const {
    habits,
    analytics,
    loading,
    error,
    pendingIds,
    fetchData,
    toggleCheckIn,
  } = useHabits();
  const [filterTab, setFilterTab] = useState('all'); // 'all' | 'pending' | 'completed'

  const todayStr = getTodayDateString();
  const todayDisplay = formatDisplayDate(todayStr);

  const stats = useMemo(() => {
    const total = habits.length;
    const completed = habits.filter((h) => h.completedToday).length;
    const pending = Math.max(0, total - completed);
    const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, completed, pending, percentage };
  }, [habits]);

  const filteredHabits = useMemo(() => {
    if (filterTab === 'pending') return habits.filter((h) => !h.completedToday);
    if (filterTab === 'completed') return habits.filter((h) => h.completedToday);
    return habits;
  }, [habits, filterTab]);

  const weeklyChartData = analytics?.weeklyChart || [];

  if (loading && habits.length === 0) {
    return <LoadingSkeleton cards={4} />;
  }

  return (
    <div className="space-y-6">
      {error && (
        <ErrorBanner
          message={error}
          onRetry={() => fetchData({ showLoader: true })}
        />
      )}

      {/* Welcome Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-indigo-100 bg-gradient-to-br from-indigo-600 via-indigo-600 to-cyan-600 p-6 text-white shadow-card dark:border-indigo-900/50 sm:p-7">
        <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-16 left-1/3 h-40 w-40 rounded-full bg-cyan-300/20 blur-2xl" />

        <div className="relative flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-indigo-50 backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5" />
              <span>{todayDisplay}</span>
            </div>
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
              {getGreeting()}! Ready to build momentum?
            </h2>
            <p className="mt-1.5 max-w-xl text-sm text-indigo-100">
              {stats.total === 0
                ? 'Start by adding your first daily habit to track streaks and progress.'
                : stats.completed === stats.total
                ? 'All habits completed for today! Your consistency is paying off.'
                : `You have completed ${stats.completed} of ${stats.total} habits today. Keep the chain alive.`}
            </p>
          </div>

          <div className="flex items-center gap-5 self-start rounded-2xl bg-white/10 p-4 backdrop-blur-md md:self-center">
            <ProgressRing
              percentage={stats.percentage}
              size={88}
              strokeWidth={8}
              color="#ffffff"
              label=""
            />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-100">
                Daily Goal
              </p>
              <p className="tabular-nums mt-0.5 text-xl font-bold">
                {stats.completed} / {stats.total}
              </p>
              <p className="text-xs text-indigo-100/90">habits checked</p>
            </div>
          </div>
        </div>
      </section>

      {/* KPI Stat Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Habits"
          value={stats.total}
          subtitle="Active tracked routines"
          icon={ListChecks}
          accentClass="bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400"
        />
        <StatCard
          title="Completed Today"
          value={stats.completed}
          subtitle="Checked off for today"
          icon={CheckCircle2}
          accentClass="bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400"
        />
        <StatCard
          title="Pending Today"
          value={stats.pending}
          subtitle={stats.pending === 0 && stats.total > 0 ? 'All caught up!' : 'Remaining today'}
          icon={Clock}
          accentClass="bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400"
        />
        <StatCard
          title="Completion Rate"
          value={`${stats.percentage}%`}
          subtitle="Today's progress"
          icon={TrendingUp}
          accentClass="bg-cyan-50 text-cyan-600 dark:bg-cyan-500/15 dark:text-cyan-400"
        />
      </section>

      {/* Main Content Split */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Today's Habits Checklist */}
        <section className="space-y-4 xl:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Today&apos;s Check-Ins
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Check off habits as you complete them
              </p>
            </div>

            <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
              {[
                { id: 'all', label: `All (${stats.total})` },
                { id: 'pending', label: `Pending (${stats.pending})` },
                { id: 'completed', label: `Done (${stats.completed})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterTab(tab.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    filterTab === tab.id
                      ? 'bg-indigo-600 text-white shadow-sm dark:bg-indigo-500'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {habits.length === 0 ? (
            <EmptyState onAction={onNewHabit} />
          ) : filteredHabits.length === 0 ? (
            <div className="rounded-2xl border border-slate-200/80 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
              <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                No habits in this view.
              </p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {filteredHabits.map((habit) => (
                <HabitCard
                  key={habit._id}
                  habit={habit}
                  isPending={pendingIds.has(habit._id)}
                  onToggle={(id) => toggleCheckIn(id, todayStr, habit.completedToday)}
                  onEdit={onEditHabit}
                  onDelete={onDeleteHabit}
                />
              ))}
            </div>
          )}
        </section>

        {/* Weekly Progress Chart & Insights */}
        <aside className="space-y-5 xl:col-span-4">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card dark:border-slate-800/80 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Weekly Progress
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Completions over the last 7 days
                </p>
              </div>
              <Link
                to="/analytics"
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
              >
                <span>Details</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="mt-4 h-56 w-full">
              {weeklyChartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={weeklyChartData}
                    margin={{ top: 8, right: 6, left: -24, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="rgba(148,163,184,0.2)"
                    />
                    <XAxis
                      dataKey="day"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 11, fill: '#94a3b8' }}
                    />
                    <YAxis
                      allowDecimals={false}
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 11, fill: '#94a3b8' }}
                    />
                    <Tooltip
                      cursor={{ fill: 'rgba(99, 102, 241, 0.08)' }}
                      contentStyle={{
                        backgroundColor: 'rgba(15, 23, 42, 0.94)',
                        border: 'none',
                        borderRadius: '12px',
                        color: '#f8fafc',
                        fontSize: '12px',
                      }}
                      formatter={(value, _name, props) => [
                        `${value} completed (${props.payload.rate}%)`,
                        props.payload.label,
                      ]}
                    />
                    <Bar dataKey="completed" radius={[8, 8, 4, 4]} maxBarSize={32}>
                      {weeklyChartData.map((entry) => (
                        <Cell
                          key={entry.date}
                          fill={
                            entry.date === todayStr ? '#6366f1' : '#38bdf8'
                          }
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-xs text-slate-400">
                  No activity data yet
                </div>
              )}
            </div>
          </div>

          {/* Streak Leaders */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card dark:border-slate-800/80 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Top Active Streaks
              </h3>
              <Flame className="h-4.5 w-4.5 text-amber-500" />
            </div>

            {habits.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                Add habits to start building streaks.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {[...habits]
                  .sort((a, b) => (b.currentStreak || 0) - (a.currentStreak || 0))
                  .slice(0, 4)
                  .map((h) => (
                    <div
                      key={h._id}
                      className="flex items-center justify-between gap-3 rounded-xl bg-slate-50/80 px-3.5 py-2.5 dark:bg-slate-800/60"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: h.color || '#6366f1' }}
                        />
                        <span className="truncate text-xs font-semibold text-slate-700 dark:text-slate-200">
                          {h.name}
                        </span>
                      </div>
                      <span className="tabular-nums shrink-0 rounded-lg bg-amber-100/80 px-2 py-0.5 text-xs font-bold text-amber-700 dark:bg-amber-500/20 dark:text-amber-300">
                        {h.currentStreak || 0}d
                      </span>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
