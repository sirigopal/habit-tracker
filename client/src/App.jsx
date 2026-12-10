import { useState } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { ThemeProvider } from './context/ThemeContext';
import { HabitProvider } from './context/HabitContext';
import { useHabits } from './hooks/useHabits';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import HabitModal from './components/HabitModal';
import ConfirmModal from './components/ConfirmModal';
import DashboardPage from './pages/DashboardPage';
import HabitsPage from './pages/HabitsPage';
import CalendarPage from './pages/CalendarPage';
import AnalyticsPage from './pages/AnalyticsPage';

const ROUTE_META = {
  '/': {
    title: 'Dashboard',
    subtitle: 'Your daily overview, streaks, and weekly momentum',
  },
  '/habits': {
    title: 'My Habits',
    subtitle: 'Create, organize, and customize your daily routines',
  },
  '/calendar': {
    title: 'History & Calendar',
    subtitle: 'Explore your monthly completion heatmap and daily logs',
  },
  '/analytics': {
    title: 'Analytics',
    subtitle: 'Track consistency trends and habit-wise performance',
  },
};

function AppShell() {
  const location = useLocation();
  const { createHabit, updateHabit, deleteHabit } = useHabits();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [habitModalOpen, setHabitModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState(null);
  const [deletingHabit, setDeletingHabit] = useState(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  const meta = ROUTE_META[location.pathname] || ROUTE_META['/'];

  const openCreateModal = () => {
    setEditingHabit(null);
    setHabitModalOpen(true);
  };

  const openEditModal = (habit) => {
    setEditingHabit(habit);
    setHabitModalOpen(true);
  };

  const handleSaveHabit = async (payload) => {
    if (editingHabit) {
      await updateHabit(editingHabit._id, payload);
    } else {
      await createHabit(payload);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingHabit) return;
    setDeletingBusy(true);
    try {
      await deleteHabit(deletingHabit._id);
      setDeletingHabit(null);
    } finally {
      setDeletingBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          title={meta.title}
          subtitle={meta.subtitle}
          onOpenSidebar={() => setSidebarOpen(true)}
          onNewHabit={openCreateModal}
        />

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Routes>
            <Route
              path="/"
              element={
                <DashboardPage
                  onNewHabit={openCreateModal}
                  onEditHabit={openEditModal}
                  onDeleteHabit={setDeletingHabit}
                />
              }
            />
            <Route
              path="/habits"
              element={
                <HabitsPage
                  onNewHabit={openCreateModal}
                  onEditHabit={openEditModal}
                  onDeleteHabit={setDeletingHabit}
                />
              }
            />
            <Route path="/calendar" element={<CalendarPage />} />
            <Route
              path="/analytics"
              element={<AnalyticsPage onNewHabit={openCreateModal} />}
            />
          </Routes>
        </main>
      </div>

      <HabitModal
        isOpen={habitModalOpen}
        onClose={() => {
          setHabitModalOpen(false);
          setEditingHabit(null);
        }}
        onSubmit={handleSaveHabit}
        initialHabit={editingHabit}
      />

      <ConfirmModal
        isOpen={Boolean(deletingHabit)}
        title={`Delete "${deletingHabit?.name}"?`}
        message="This will permanently remove the habit and all of its historical check-in records. This action cannot be undone."
        confirmLabel="Delete Habit"
        loading={deletingBusy}
        onCancel={() => setDeletingHabit(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <HabitProvider>
        <AppShell />
        <Toaster
          position="bottom-right"
          toastOptions={{
            duration: 3200,
            style: {
              borderRadius: '14px',
              background: '#0f172a',
              color: '#f8fafc',
              fontSize: '13px',
              fontWeight: 500,
            },
          }}
        />
      </HabitProvider>
    </ThemeProvider>
  );
}
