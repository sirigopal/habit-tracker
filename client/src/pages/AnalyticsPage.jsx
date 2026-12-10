import { Award, CheckCheck, Flame, Percent, Trophy } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useHabits } from '../hooks/useHabits';
import { CATEGORY_STYLES } from '../utils/constants';
import StatCard from '../components/StatCard';
import WeeklyStreakBars from '../components/WeeklyStreakBars';
import LoadingSkeleton from '../components/LoadingSkeleton';
import ErrorBanner from '../components/ErrorBanner';
import EmptyState from '../components/EmptyState';

export default function AnalyticsPage({ onNewHabit }) {
  const {
    habits,
    analytics,
    analyticsDays,
    loading,
    error,
    fetchData,
    changeAnalyticsRange,
  } = useHabits();

  if (loading && !analytics) {
    return <LoadingSkeleton cards={4} />;
  }

  const summary = analytics?.summary || {
    overallConsistency: 0,
    totalCheckIns: 0,
    bestCurrentStreak: 0,
    bestLongestStreak: 0,
  };

  const weeklyChart = analytics?.weeklyChart || [];
  const dailyTrend = analytics?.dailyTrend || [];
  const monthlyChart = analytics?.monthlyChart || [];
  const categoryStats = analytics?.categoryStats || [];
  const habitPerformance = analytics?.habitPerformance || habits;

  return (
    <div className="space-y-6">
      {error && (
        <ErrorBanner
          message={error}
          onRetry={() => fetchData({ showLoader: true })}
        />
      )}

      {/* Range Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Performance Overview
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Computed directly from your MongoDB check-in history
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          {[7, 30, 90].map((days) => (
            <button
              key={days}
              type="button"
              onClick={() => changeAnalyticsRange(days)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                analyticsDays === days
                  ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              Last {days}d
            </button>
          ))}
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Overall Consistency"
          value={`${summary.overallConsistency}%`}
          subtitle="30-day average across habits"
          icon={Percent}
          accentClass="bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400"
        />
        <StatCard
          title="Total Check-Ins"
          value={summary.totalCheckIns}
          subtitle="All-time completions"
          icon={CheckCheck}
          accentClass="bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400"
        />
        <StatCard
          title="Active Best Streak"
          value={`${summary.bestCurrentStreak}d`}
          subtitle="Highest ongoing streak"
          icon={Flame}
          accentClass="bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400"
        />
        <StatCard
          title="All-Time Record"
          value={`${summary.bestLongestStreak}d`}
          subtitle="Longest streak achieved"
          icon={Trophy}
          accentClass="bg-cyan-50 text-cyan-600 dark:bg-cyan-500/15 dark:text-cyan-400"
        />
      </div>

      {habits.length === 0 ? (
        <EmptyState onAction={onNewHabit} />
      ) : (
        <>
          {/* Charts Grid */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Weekly Completion Bar Chart */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card dark:border-slate-800/80 dark:bg-slate-900">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Weekly Completion
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Daily completions over the past 7 days
              </p>

              <div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={weeklyChart}
                    margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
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
                      formatter={(val, _name, props) => [
                        `${val} / ${props.payload.scheduled || props.payload.totalHabits} (${props.payload.rate}%)`,
                        props.payload.label,
                      ]}
                    />
                    <Bar
                      dataKey="completed"
                      fill="#6366f1"
                      radius={[8, 8, 4, 4]}
                      maxBarSize={36}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Daily Completion Rate Trend */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card dark:border-slate-800/80 dark:bg-slate-900">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Daily Consistency Trend ({analyticsDays} Days)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Daily completion percentage over time
              </p>

              <div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={dailyTrend}
                    margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="rateGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="rgba(148,163,184,0.2)"
                    />
                    <XAxis
                      dataKey="label"
                      axisLine={false}
                      tickLine={false}
                      minTickGap={24}
                      tick={{ fontSize: 11, fill: '#94a3b8' }}
                    />
                    <YAxis
                      domain={[0, 100]}
                      unit="%"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 11, fill: '#94a3b8' }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'rgba(15, 23, 42, 0.94)',
                        border: 'none',
                        borderRadius: '12px',
                        color: '#f8fafc',
                        fontSize: '12px',
                      }}
                      formatter={(val) => [`${val}%`, 'Completion Rate']}
                    />
                    <Area
                      type="monotone"
                      dataKey="rate"
                      stroke="#06b6d4"
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#rateGradient)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Monthly Completions Chart */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card dark:border-slate-800/80 dark:bg-slate-900">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Monthly Activity
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Total check-ins across the last 6 months
              </p>

              <div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={monthlyChart}
                    margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="rgba(148,163,184,0.2)"
                    />
                    <XAxis
                      dataKey="label"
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
                      cursor={{ fill: 'rgba(16, 185, 129, 0.08)' }}
                      contentStyle={{
                        backgroundColor: 'rgba(15, 23, 42, 0.94)',
                        border: 'none',
                        borderRadius: '12px',
                        color: '#f8fafc',
                        fontSize: '12px',
                      }}
                      formatter={(val, _name, props) => [
                        `${val} check-ins (${props.payload.rate}% rate)`,
                        props.payload.label,
                      ]}
                    />
                    <Bar
                      dataKey="completed"
                      fill="#10b981"
                      radius={[8, 8, 4, 4]}
                      maxBarSize={38}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Category Breakdown */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card dark:border-slate-800/80 dark:bg-slate-900">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Category Breakdown
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Consistency across your life areas
              </p>

              <div className="mt-5 space-y-4">
                {categoryStats.map((cat) => {
                  const style =
                    CATEGORY_STYLES[cat.category] || CATEGORY_STYLES.Personal;
                  return (
                    <div key={cat.category} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <span className={`h-2.5 w-2.5 rounded-full ${style.dot}`} />
                          <span className="font-semibold text-slate-700 dark:text-slate-200">
                            {cat.category}
                          </span>
                          <span className="text-slate-400 dark:text-slate-500">
                            ({cat.habitCount} {cat.habitCount === 1 ? 'habit' : 'habits'})
                          </span>
                        </div>
                        <span className="tabular-nums font-bold text-slate-800 dark:text-slate-100">
                          {cat.completionRate}%
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${style.dot}`}
                          style={{ width: `${cat.completionRate}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Habit-wise Performance Table */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card dark:border-slate-800/80 dark:bg-slate-900 sm:p-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Habit-Wise Performance
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Detailed consistency and streak breakdown per habit
                </p>
              </div>
              <Award className="h-5 w-5 text-indigo-500" />
            </div>

            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:border-slate-800 dark:text-slate-500">
                    <th className="pb-3 pr-4">Habit</th>
                    <th className="pb-3 px-3">Category</th>
                    <th className="pb-3 px-3">Current Streak</th>
                    <th className="pb-3 px-3">Longest</th>
                    <th className="pb-3 px-3">Total Check-Ins</th>
                    <th className="pb-3 px-3">Last 7 Days</th>
                    <th className="pb-3 pl-3 text-right">Consistency</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {habitPerformance.map((h) => {
                    const catStyle =
                      CATEGORY_STYLES[h.category] || CATEGORY_STYLES.Personal;
                    return (
                      <tr
                        key={h._id}
                        className="transition hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                      >
                        <td className="py-3.5 pr-4">
                          <div className="flex items-center gap-2.5">
                            <span
                              className="h-3 w-3 shrink-0 rounded-full"
                              style={{ backgroundColor: h.color || '#6366f1' }}
                            />
                            <span className="font-semibold text-slate-800 dark:text-slate-100">
                              {h.name}
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 px-3">
                          <span
                            className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${catStyle.badge}`}
                          >
                            {h.category}
                          </span>
                        </td>
                        <td className="tabular-nums py-3.5 px-3 font-semibold text-amber-600 dark:text-amber-400">
                          {h.currentStreak || 0} days
                        </td>
                        <td className="tabular-nums py-3.5 px-3 text-slate-600 dark:text-slate-300">
                          {h.longestStreak || 0} days
                        </td>
                        <td className="tabular-nums py-3.5 px-3 text-slate-600 dark:text-slate-300">
                          {h.totalCompletions || 0}
                        </td>
                        <td className="py-3.5 px-3 w-40">
                          <WeeklyStreakBars
                            weeklyProgress={h.weeklyProgress}
                            color={h.color || '#6366f1'}
                            compact
                          />
                        </td>
                        <td className="py-3.5 pl-3 text-right">
                          <div className="inline-flex items-center gap-2">
                            <div className="h-2 w-16 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                              <div
                                className="h-full rounded-full"
                                style={{
                                  width: `${h.completionRate || 0}%`,
                                  backgroundColor: h.color || '#6366f1',
                                }}
                              />
                            </div>
                            <span className="tabular-nums w-9 text-xs font-bold text-slate-800 dark:text-slate-100">
                              {h.completionRate || 0}%
                            </span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
