import { useContext } from 'react';
import { HabitContext } from '../context/HabitContext';

export function useHabits() {
  const ctx = useContext(HabitContext);
  if (!ctx) {
    throw new Error('useHabits must be used within a HabitProvider');
  }
  return ctx;
}
