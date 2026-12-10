export const CATEGORIES = [
  'Health',
  'Fitness',
  'Study',
  'Productivity',
  'Personal',
  'Lifestyle',
];

export const CATEGORY_STYLES = {
  Health: {
    badge:
      'bg-cyan-50 text-cyan-700 border-cyan-200/70 dark:bg-cyan-950/60 dark:text-cyan-300 dark:border-cyan-800/60',
    dot: 'bg-cyan-500',
  },
  Fitness: {
    badge:
      'bg-emerald-50 text-emerald-700 border-emerald-200/70 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/60',
    dot: 'bg-emerald-500',
  },
  Study: {
    badge:
      'bg-indigo-50 text-indigo-700 border-indigo-200/70 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/60',
    dot: 'bg-indigo-500',
  },
  Productivity: {
    badge:
      'bg-amber-50 text-amber-700 border-amber-200/70 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/60',
    dot: 'bg-amber-500',
  },
  Personal: {
    badge:
      'bg-violet-50 text-violet-700 border-violet-200/70 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800/60',
    dot: 'bg-violet-500',
  },
  Lifestyle: {
    badge:
      'bg-pink-50 text-pink-700 border-pink-200/70 dark:bg-pink-950/60 dark:text-pink-300 dark:border-pink-800/60',
    dot: 'bg-pink-500',
  },
};

export const HABIT_COLORS = [
  { name: 'Indigo', value: '#6366f1' },
  { name: 'Cyan', value: '#06b6d4' },
  { name: 'Emerald', value: '#10b981' },
  { name: 'Amber', value: '#f59e0b' },
  { name: 'Violet', value: '#8b5cf6' },
  { name: 'Rose', value: '#ec4899' },
  { name: 'Blue', value: '#3b82f6' },
  { name: 'Orange', value: '#f97316' },
];

export const FREQUENCIES = [
  { value: 'daily', label: 'Daily', description: 'Every day of the week' },
  { value: 'weekly', label: 'Weekly', description: 'Selected days each week' },
  { value: 'custom', label: 'Custom', description: 'Custom day schedule' },
];
