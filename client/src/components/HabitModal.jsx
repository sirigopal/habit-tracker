import { useEffect, useState } from 'react';
import { Check, Loader2, X } from 'lucide-react';
import { CATEGORIES, FREQUENCIES, HABIT_COLORS } from '../utils/constants';
import { WEEKDAYS } from '../utils/dateUtils';

const INITIAL_FORM = {
  name: '',
  description: '',
  category: 'Health',
  frequency: 'daily',
  targetDays: [0, 1, 2, 3, 4, 5, 6],
  color: '#6366f1',
};

export default function HabitModal({
  isOpen,
  onClose,
  onSubmit,
  initialHabit = null,
}) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [validationError, setValidationError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (initialHabit) {
      setForm({
        name: initialHabit.name || '',
        description: initialHabit.description || '',
        category: initialHabit.category || 'Health',
        frequency: initialHabit.frequency || 'daily',
        targetDays:
          Array.isArray(initialHabit.targetDays) && initialHabit.targetDays.length
            ? [...initialHabit.targetDays]
            : [0, 1, 2, 3, 4, 5, 6],
        color: initialHabit.color || '#6366f1',
      });
    } else {
      setForm(INITIAL_FORM);
    }
    setValidationError('');
  }, [isOpen, initialHabit]);

  if (!isOpen) return null;

  const handleFrequencyChange = (freq) => {
    setForm((prev) => ({
      ...prev,
      frequency: freq,
      targetDays:
        freq === 'daily'
          ? [0, 1, 2, 3, 4, 5, 6]
          : prev.targetDays.length === 7
          ? [1, 2, 3, 4, 5]
          : prev.targetDays,
    }));
  };

  const toggleTargetDay = (dayVal) => {
    setForm((prev) => {
      const exists = prev.targetDays.includes(dayVal);
      if (exists && prev.targetDays.length === 1) {
        setValidationError('Select at least one target day.');
        return prev;
      }
      setValidationError('');
      const nextDays = exists
        ? prev.targetDays.filter((d) => d !== dayVal)
        : [...prev.targetDays, dayVal].sort((a, b) => a - b);

      return {
        ...prev,
        targetDays: nextDays,
        frequency: nextDays.length === 7 ? 'daily' : 'custom',
      };
    });
  };

  const applyPreset = (days, freq = 'custom') => {
    setValidationError('');
    setForm((prev) => ({
      ...prev,
      targetDays: days,
      frequency: days.length === 7 ? 'daily' : freq,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setValidationError('Please enter a habit name.');
      return;
    }
    if (form.targetDays.length === 0) {
      setValidationError('Please select at least one target day.');
      return;
    }

    setSubmitting(true);
    setValidationError('');
    try {
      await onSubmit({
        name: form.name.trim(),
        description: form.description.trim(),
        category: form.category,
        frequency: form.frequency,
        targetDays: form.targetDays,
        color: form.color,
      });
      onClose();
    } catch (err) {
      setValidationError(err.message || 'Could not save habit');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="habit-modal-title"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-slate-800">
          <div>
            <h2
              id="habit-modal-title"
              className="text-lg font-bold text-slate-900 dark:text-white"
            >
              {initialHabit ? 'Edit Habit' : 'Create New Habit'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {initialHabit
                ? 'Update your habit details and target schedule'
                : 'Define a clear, repeatable daily goal to build consistency'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-300"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="max-h-[80vh] overflow-y-auto p-6 space-y-5">
          {validationError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300">
              {validationError}
            </div>
          )}

          {/* Habit Name */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Habit Name *
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g., Morning Hydration, Read 20 Pages"
              maxLength={100}
              autoFocus
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800/70 dark:text-white dark:focus:border-indigo-400 dark:focus:bg-slate-800"
            />
          </div>

          {/* Description */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Description
            </label>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Optional cue or daily target (e.g., 500ml water right after waking up)"
              rows={2}
              maxLength={300}
              className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800/70 dark:text-white dark:focus:border-indigo-400 dark:focus:bg-slate-800"
            />
          </div>

          {/* Category */}
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Category
            </label>
            <div className="grid grid-cols-3 gap-2">
              {CATEGORIES.map((cat) => {
                const selected = form.category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setForm({ ...form, category: cat })}
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                      selected
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-500/20 dark:text-indigo-300'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Frequency */}
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Frequency
            </label>
            <div className="grid grid-cols-3 gap-2">
              {FREQUENCIES.map((freq) => {
                const selected = form.frequency === freq.value;
                return (
                  <button
                    key={freq.value}
                    type="button"
                    onClick={() => handleFrequencyChange(freq.value)}
                    className={`rounded-xl border px-3 py-2 text-left transition ${
                      selected
                        ? 'border-indigo-500 bg-indigo-50 dark:border-indigo-400 dark:bg-indigo-500/20'
                        : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/60 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span
                      className={`block text-xs font-semibold ${
                        selected
                          ? 'text-indigo-700 dark:text-indigo-300'
                          : 'text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {freq.label}
                    </span>
                    <span className="block text-[10px] text-slate-400 dark:text-slate-500">
                      {freq.description}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Target Days */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Target Days
              </label>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => applyPreset([0, 1, 2, 3, 4, 5, 6], 'daily')}
                  className="rounded-lg px-2 py-0.5 text-[11px] font-medium text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-950/60"
                >
                  All
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset([1, 2, 3, 4, 5], 'custom')}
                  className="rounded-lg px-2 py-0.5 text-[11px] font-medium text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-950/60"
                >
                  Weekdays
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset([0, 6], 'weekly')}
                  className="rounded-lg px-2 py-0.5 text-[11px] font-medium text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-950/60"
                >
                  Weekends
                </button>
              </div>
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {WEEKDAYS.map((day) => {
                const active = form.targetDays.includes(day.value);
                return (
                  <button
                    key={day.value}
                    type="button"
                    onClick={() => toggleTargetDay(day.value)}
                    className={`rounded-xl py-2 text-xs font-semibold transition ${
                      active
                        ? 'text-white shadow-sm'
                        : 'border border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                    style={active ? { backgroundColor: form.color } : undefined}
                  >
                    {day.short}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Color Swatches */}
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Accent Color
            </label>
            <div className="flex flex-wrap items-center gap-2.5">
              {HABIT_COLORS.map((c) => {
                const selected = form.color.toLowerCase() === c.value.toLowerCase();
                return (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => setForm({ ...form, color: c.value })}
                    title={c.name}
                    className={`flex h-8 w-8 items-center justify-center rounded-full transition-transform ${
                      selected ? 'scale-110 ring-2 ring-offset-2 ring-slate-400 dark:ring-offset-slate-900' : 'hover:scale-105'
                    }`}
                    style={{ backgroundColor: c.value }}
                    aria-label={`Select color ${c.name}`}
                  >
                    {selected && <Check className="h-4 w-4 text-white stroke-[3]" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60 dark:bg-indigo-500 dark:hover:bg-indigo-600"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{initialHabit ? 'Save Changes' : 'Create Habit'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
