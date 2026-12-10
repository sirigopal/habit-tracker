import { useMemo, useState } from 'react';
import { Plus, Search, SlidersHorizontal } from 'lucide-react';
import { useHabits } from '../hooks/useHabits';
import { CATEGORIES } from '../utils/constants';
import { getTodayDateString } from '../utils/dateUtils';
import HabitCard from '../components/HabitCard';
import EmptyState from '../components/EmptyState';
import LoadingSkeleton from '../components/LoadingSkeleton';
import ErrorBanner from '../components/ErrorBanner';

export default function HabitsPage({ onNewHabit, onEditHabit, onDeleteHabit }) {
  const { habits, loading, error, pendingIds, fetchData, toggleCheckIn } =
    useHabits();

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [sortBy, setSortBy] = useState('newest');

  const todayStr = getTodayDateString();

  const filteredHabits = useMemo(() => {
    const query = search.trim().toLowerCase();
    const list = habits.filter((h) => {
      const matchesCat =
        selectedCategory === 'All' || h.category === selectedCategory;
      const matchesSearch =
        !query ||
        h.name.toLowerCase().includes(query) ||
        (h.description || '').toLowerCase().includes(query);
      return matchesCat && matchesSearch;
    });

    if (sortBy === 'streak') {
      return [...list].sort(
        (a, b) => (b.currentStreak || 0) - (a.currentStreak || 0)
      );
    }
    if (sortBy === 'rate') {
      return [...list].sort(
        (a, b) => (b.completionRate || 0) - (a.completionRate || 0)
      );
    }
    if (sortBy === 'name') {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    return list;
  }, [habits, search, selectedCategory, sortBy]);

  if (loading && habits.length === 0) {
    return <LoadingSkeleton cards={6} />;
  }

  return (
    <div className="space-y-6">
      {error && (
        <ErrorBanner
          message={error}
          onRetry={() => fetchData({ showLoader: true })}
        />
      )}

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-card dark:border-slate-800/80 dark:bg-slate-900">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search habits by name or description..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-10 pr-4 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800/70 dark:text-white dark:focus:border-indigo-400"
            />
          </div>

          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800/70">
              <SlidersHorizontal className="h-3.5 w-3.5 text-slate-400" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="bg-transparent text-xs font-semibold text-slate-700 outline-none dark:text-slate-200"
                aria-label="Sort habits"
              >
                <option value="newest" className="dark:bg-slate-900">
                  Newest First
                </option>
                <option value="streak" className="dark:bg-slate-900">
                  Highest Streak
                </option>
                <option value="rate" className="dark:bg-slate-900">
                  Best Consistency
                </option>
                <option value="name" className="dark:bg-slate-900">
                  Name (A-Z)
                </option>
              </select>
            </div>

            <button
              type="button"
              onClick={onNewHabit}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600 sm:hidden"
            >
              <Plus className="h-4 w-4" />
              <span>Add</span>
            </button>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {['All', ...CATEGORIES].map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-indigo-600 text-white shadow-sm dark:bg-indigo-500'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Habits Grid */}
      {habits.length === 0 ? (
        <EmptyState onAction={onNewHabit} />
      ) : filteredHabits.length === 0 ? (
        <EmptyState
          title="No matching habits"
          description="Try clearing your search term or selecting a different category."
          actionLabel="Reset Filters"
          onAction={() => {
            setSearch('');
            setSelectedCategory('All');
          }}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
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
    </div>
  );
}
