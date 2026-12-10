# HabitFlow – Habit & Daily Goal Tracker

HabitFlow is a full-stack habit and daily goal tracking web application built with React, Vite, Tailwind CSS, Express.js, and MongoDB. It helps users establish daily routines, record check-ins with instant feedback, track current and longest streaks, explore historical activity on an interactive calendar heatmap, and analyze consistency trends with interactive charts.

---

## Features

- **Modern Productivity Dashboard**: Time-aware greeting, daily goal completion ring, summary KPI cards (total habits, completed today, pending today, completion percentage), interactive today's check-in cards, top active streaks, and a 7-day weekly progress chart.
- **Habit Management (Full CRUD)**: Create, edit, and delete habits with name, description, category (`Health`, `Fitness`, `Study`, `Productivity`, `Personal`, `Lifestyle`), frequency (`daily`, `weekly`, `custom`), target days of the week, and custom accent color.
- **Instant Daily Check-Ins**: Optimistic UI updates with automatic rollback on API failure, duplicate check-in prevention enforced by a MongoDB unique compound index, and immediate dashboard/streak recalculation.
- **Streak Tracking**: Real-time calculation of `currentStreak`, `longestStreak`, 7-day visual streak bars, and 30-day consistency rate from live MongoDB check-in records—correctly accounting for scheduled target days and missed days.
- **History & Calendar Heatmap**: Monthly calendar grid color-coded by completion status (all completed, partial, missed, upcoming), month navigation, habit filtering, and a selected-day historical checklist supporting retroactive check-in toggles.
- **Analytics & Insights**: Recharts visualizations for weekly completion bars, daily consistency area trends (7d / 30d / 90d), 6-month activity totals, category breakdown bars, and a habit-wise performance table.
- **Polished UX**: Light and dark mode toggle (persisted in `localStorage`), responsive sidebar + mobile drawer, toast notifications, loading skeletons, empty states, delete confirmation modal, and graceful API error handling.

---

## Technology Stack

### Frontend
- **React 18** with **Vite**
- **JavaScript (ES2022+)**
- **Tailwind CSS** (class-based dark mode)
- **React Router DOM**
- **Axios** (centralized API client & error interceptor)
- **Recharts** (bar & area visualizations)
- **Lucide React** (icons)
- **React Hot Toast** (notifications)

### Backend
- **Node.js** & **Express.js**
- **MongoDB** & **Mongoose**
- **dotenv** & **CORS**

---

## Folder Structure

```text
habit-goal-tracker/
├── client/
│   ├── public/
│   │   └── favicon.svg
│   ├── src/
│   │   ├── components/
│   │   │   ├── ConfirmModal.jsx
│   │   │   ├── EmptyState.jsx
│   │   │   ├── ErrorBanner.jsx
│   │   │   ├── HabitCard.jsx
│   │   │   ├── HabitModal.jsx
│   │   │   ├── Header.jsx
│   │   │   ├── LoadingSkeleton.jsx
│   │   │   ├── ProgressRing.jsx
│   │   │   ├── Sidebar.jsx
│   │   │   ├── StatCard.jsx
│   │   │   └── WeeklyStreakBars.jsx
│   │   ├── context/
│   │   │   ├── HabitContext.jsx
│   │   │   └── ThemeContext.jsx
│   │   ├── hooks/
│   │   │   ├── useHabits.js
│   │   │   └── useTheme.js
│   │   ├── pages/
│   │   │   ├── AnalyticsPage.jsx
│   │   │   ├── CalendarPage.jsx
│   │   │   ├── DashboardPage.jsx
│   │   │   └── HabitsPage.jsx
│   │   ├── services/
│   │   │   └── api.js
│   │   ├── utils/
│   │   │   ├── constants.js
│   │   │   └── dateUtils.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   └── vite.config.js
├── server/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── analyticsController.js
│   │   ├── checkInController.js
│   │   └── habitController.js
│   ├── middleware/
│   │   ├── errorMiddleware.js
│   │   └── validateObjectId.js
│   ├── models/
│   │   ├── CheckIn.js
│   │   └── Habit.js
│   ├── routes/
│   │   ├── analyticsRoutes.js
│   │   ├── checkInRoutes.js
│   │   └── habitRoutes.js
│   ├── utils/
│   │   ├── dateUtils.js
│   │   └── streakUtils.js
│   ├── .env.example
│   ├── package.json
│   ├── seed.js
│   └── server.js
├── .gitignore
├── package.json
└── README.md
```

---

## Architecture Overview

1. **Client Layer (`client/`)**: A React SPA communicates exclusively with the REST API through `client/src/services/api.js` using `VITE_API_URL`. `HabitContext` manages global state and performs optimistic UI updates on check-ins and edits, rolling back automatically and displaying a toast notification if the backend request fails.
2. **API Layer (`server/`)**: Express routes handle validation (`validateObjectId`), delegate business logic to controllers, and route failures to centralized error-handling middleware (`errorMiddleware.js`).
3. **Persistence & Analytics Layer (`server/models/` & `server/utils/`)**: Mongoose persists `Habit` and `CheckIn` documents in MongoDB. Streaks, 7-day progress strips, completion rates, and multi-range analytics are calculated dynamically from stored check-in documents.

---

## Database Schema

### `Habit` Collection (`server/models/Habit.js`)
| Field | Type | Constraints / Default |
| --- | --- | --- |
| `name` | `String` | Required, trimmed, 1–100 chars |
| `description` | `String` | Trimmed, max 300 chars, default `""` |
| `category` | `String` | Enum: `Health`, `Fitness`, `Study`, `Productivity`, `Personal`, `Lifestyle` |
| `frequency` | `String` | Enum: `daily`, `weekly`, `custom`, default `daily` |
| `targetDays` | `[Number]` | Unique integers `0` (Sun) – `6` (Sat), non-empty, default `[0,1,2,3,4,5,6]` |
| `color` | `String` | 6-digit hex color, default `#6366f1` |
| `createdAt` | `Date` | Auto-managed by Mongoose timestamps |
| `updatedAt` | `Date` | Auto-managed by Mongoose timestamps |

### `CheckIn` Collection (`server/models/CheckIn.js`)
| Field | Type | Constraints / Default |
| --- | --- | --- |
| `habitId` | `ObjectId` | Required, references `Habit` |
| `date` | `String` | Required, `YYYY-MM-DD` format |
| `completed` | `Boolean` | Default `true` |
| `createdAt` | `Date` | Auto-managed timestamp |

- **Unique Compound Index**: `{ habitId: 1, date: 1 }` (`unique: true`) prevents duplicate check-ins for the same habit on the same date.

---

## API Endpoint Documentation

Base URL: `http://localhost:5000/api`

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Service and MongoDB connection health check |
| `GET` | `/api/habits` | List all habits with computed streaks, 7-day progress, and consistency (`?date=YYYY-MM-DD&category=...`) |
| `GET` | `/api/habits/:id` | Get a single habit with stats and check-in history |
| `POST` | `/api/habits` | Create a new habit |
| `PUT` | `/api/habits/:id` | Update an existing habit |
| `DELETE` | `/api/habits/:id` | Delete a habit and cascade-delete its check-ins |
| `POST` | `/api/habits/:id/checkins` | Record a check-in (`{ "date": "YYYY-MM-DD" }`; returns `409` on duplicate) |
| `DELETE` | `/api/habits/:id/checkins/:date` | Remove a check-in for a specific date (`YYYY-MM-DD`) |
| `GET` | `/api/checkins` | Query check-ins by `?habitId=`, `?date=`, `?month=YYYY-MM`, or `?startDate=&endDate=` |
| `GET` | `/api/analytics` | Compute summary KPIs, weekly bar data, daily trend (`?days=7\|30\|90`), 6-month totals, category stats, and habit performance |

---

## Environment Variable Setup

### Server (`server/.env`)
Copy `server/.env.example` to `server/.env`:
```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/habitflow
CLIENT_URL=http://localhost:5173
NODE_ENV=development
```

### Client (`client/.env`)
Copy `client/.env.example` to `client/.env`:
```env
VITE_API_URL=http://localhost:5000/api
```

> **Security Note**: Never commit `.env` files or database credentials to version control. Only `.env.example` files are tracked.

---

## Installation & Local Development

### Prerequisites
- **Node.js** v18+ and **npm**
- **MongoDB** running locally (`mongodb://127.0.0.1:27017`) or a MongoDB Atlas connection string

### 1. Install Dependencies
From the project root:
```bash
npm run install:all
```
Or install each workspace individually:
```bash
npm install
npm --prefix server install
npm --prefix client install
```

### 2. Seed Sample Data (Optional)
Populate MongoDB with 6 realistic sample habits and 35 days of historical check-ins (only inserts when the database is empty, or pass `--force` to reset):
```bash
npm run seed
```

### 3. Run Frontend & Backend

**Option A — Run both concurrently from project root:**
```bash
npm run dev
```

**Option B — Run backend and frontend independently in separate terminals:**

Terminal 1 (Backend API on `http://localhost:5000`):
```bash
cd server
npm run dev
```

Terminal 2 (Frontend Vite app on `http://localhost:5173`):
```bash
cd client
npm run dev
```

---

## Screenshots

> Add application screenshots to `docs/screenshots/` and link them below:

- **Dashboard (Light & Dark Mode)**: `![Dashboard](docs/screenshots/dashboard.png)`
- **My Habits & Creation Modal**: `![My Habits](docs/screenshots/habits.png)`
- **Calendar Heatmap & Day Checklist**: `![Calendar](docs/screenshots/calendar.png)`
- **Analytics & Consistency Trends**: `![Analytics](docs/screenshots/analytics.png)`

---

## Future Enhancements

- User authentication (JWT / OAuth) for multi-user workspaces
- Push / email reminders for pending daily habits
- Habit notes and mood journaling on check-ins
- CSV / JSON export for historical habit data
- Drag-and-drop habit ordering and routine grouping (Morning / Afternoon / Evening)
