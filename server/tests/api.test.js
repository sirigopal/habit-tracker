const { after, before, describe, it } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const mongoose = require('mongoose');

const { app } = require('../server');
const Habit = require('../models/Habit');
const CheckIn = require('../models/CheckIn');
const { computeHabitStats } = require('../utils/streakUtils');
const { addDays, isValidDateString, getMonthBounds } = require('../utils/dateUtils');

// Minimal in-memory Mongoose query wrapper for offline HTTP endpoint verification
function wrapQuery(result) {
  const q = {
    sort() {
      return q;
    },
    populate() {
      return q;
    },
    lean() {
      return Promise.resolve(result);
    },
    then(resolve, reject) {
      return Promise.resolve(result).then(resolve, reject);
    },
  };
  return q;
}

describe('Date & Streak Utilities', () => {
  it('validates YYYY-MM-DD dates and month bounds accurately', () => {
    assert.equal(isValidDateString('2026-12-10'), true);
    assert.equal(isValidDateString('2026-02-30'), false);
    assert.equal(isValidDateString('12-10-2026'), false);
    assert.deepEqual(getMonthBounds('2026-02'), {
      startDate: '2026-02-01',
      endDate: '2026-02-28',
    });
  });

  it('computes currentStreak, longestStreak, and handles missed days correctly', () => {
    const refDate = '2026-12-10';
    const habit = {
      _id: new mongoose.Types.ObjectId(),
      name: 'Read',
      targetDays: [0, 1, 2, 3, 4, 5, 6],
      createdAt: new Date('2026-11-01T10:00:00Z'),
    };

    const checkIns = [
      { date: '2026-11-20', completed: true },
      { date: '2026-11-21', completed: true },
      { date: '2026-11-22', completed: true },
      { date: '2026-11-23', completed: true },
      { date: '2026-12-09', completed: true },
      { date: '2026-12-10', completed: true },
    ];

    const stats = computeHabitStats(habit, checkIns, refDate);
    assert.equal(stats.currentStreak, 2);
    assert.equal(stats.longestStreak, 4);
    assert.equal(stats.completedToday, true);
    assert.equal(stats.weeklyProgress.length, 7);
    assert.equal(stats.weeklyProgress[6].date, refDate);
    assert.equal(stats.weeklyProgress[6].completed, true);
  });

  it('preserves active streak through yesterday when today is still pending, and resets on missed yesterday', () => {
    const refDate = '2026-12-10';
    const habit = {
      _id: new mongoose.Types.ObjectId(),
      name: 'Stretch',
      targetDays: [0, 1, 2, 3, 4, 5, 6],
      createdAt: new Date('2026-12-01T10:00:00Z'),
    };

    const pendingTodayStats = computeHabitStats(
      habit,
      [
        { date: '2026-12-08', completed: true },
        { date: '2026-12-09', completed: true },
      ],
      refDate
    );
    assert.equal(pendingTodayStats.completedToday, false);
    assert.equal(pendingTodayStats.currentStreak, 2);

    const missedYesterdayStats = computeHabitStats(
      habit,
      [{ date: '2026-12-08', completed: true }],
      refDate
    );
    assert.equal(missedYesterdayStats.currentStreak, 0);
  });

  it('handles custom targetDays without breaking streak on unscheduled rest days', () => {
    // 2026-12-10 is Thursday (4). Schedule: Tue (2), Thu (4)
    const refDate = '2026-12-10';
    const habit = {
      _id: new mongoose.Types.ObjectId(),
      name: 'Gym',
      targetDays: [2, 4],
      createdAt: new Date('2026-12-01T10:00:00Z'),
    };

    const stats = computeHabitStats(
      habit,
      [
        { date: '2026-12-03', completed: true },
        { date: '2026-12-08', completed: true },
        { date: '2026-12-10', completed: true },
      ],
      refDate
    );
    assert.equal(stats.currentStreak, 3);
  });
});

describe('Mongoose Schema & Index Validation', () => {
  it('validates Habit fields and rejects invalid categories/colors/targetDays', () => {
    const valid = new Habit({
      name: 'Meditate',
      category: 'Personal',
      frequency: 'daily',
      targetDays: [0, 1, 2, 3, 4, 5, 6],
      color: '#6366f1',
    });
    assert.equal(valid.validateSync(), undefined);

    const invalid = new Habit({
      name: '',
      category: 'InvalidCategory',
      color: 'blue',
      targetDays: [9],
    });
    const err = invalid.validateSync();
    assert.ok(err.errors.name);
    assert.ok(err.errors.category);
    assert.ok(err.errors.color);
    assert.ok(err.errors.targetDays);
  });

  it('defines unique compound index on CheckIn (habitId, date)', () => {
    const indexes = CheckIn.schema.indexes();
    const hasCompoundUnique = indexes.some(
      ([fields, opts]) =>
        fields.habitId === 1 && fields.date === 1 && opts.unique === true
    );
    assert.equal(hasCompoundUnique, true);
  });
});

describe('Express REST API Endpoints', () => {
  let server;
  let baseUrl;
  const habitsStore = [];
  const checkInsStore = [];
  const originals = {};

  before(async () => {
    originals.habitFind = Habit.find;
    originals.habitFindById = Habit.findById;
    originals.habitCreate = Habit.create;
    originals.habitFindByIdAndUpdate = Habit.findByIdAndUpdate;
    originals.habitFindByIdAndDelete = Habit.findByIdAndDelete;
    originals.checkInFind = CheckIn.find;
    originals.checkInFindOne = CheckIn.findOne;
    originals.checkInCreate = CheckIn.create;
    originals.checkInFindOneAndDelete = CheckIn.findOneAndDelete;
    originals.checkInDeleteMany = CheckIn.deleteMany;

    Habit.find = (filter = {}) => {
      let res = [...habitsStore];
      if (filter.category) res = res.filter((h) => h.category === filter.category);
      return wrapQuery(res.sort((a, b) => b.createdAt - a.createdAt));
    };

    Habit.findById = (id) => {
      const found = habitsStore.find((h) => String(h._id) === String(id)) || null;
      return wrapQuery(found);
    };

    Habit.create = async (payload) => {
      const doc = new Habit(payload);
      const err = doc.validateSync();
      if (err) throw err;
      const obj = {
        ...doc.toObject(),
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      habitsStore.push(obj);
      return obj;
    };

    Habit.findByIdAndUpdate = (id, payload) => {
      const idx = habitsStore.findIndex((h) => String(h._id) === String(id));
      if (idx === -1) return wrapQuery(null);
      habitsStore[idx] = {
        ...habitsStore[idx],
        ...payload,
        updatedAt: new Date(),
      };
      return wrapQuery(habitsStore[idx]);
    };

    Habit.findByIdAndDelete = async (id) => {
      const idx = habitsStore.findIndex((h) => String(h._id) === String(id));
      if (idx === -1) return null;
      const [removed] = habitsStore.splice(idx, 1);
      return removed;
    };

    CheckIn.find = (query = {}) => {
      let res = [...checkInsStore];
      if (query.habitId?.$in) {
        const set = new Set(query.habitId.$in.map(String));
        res = res.filter((c) => set.has(String(c.habitId)));
      } else if (query.habitId) {
        res = res.filter((c) => String(c.habitId) === String(query.habitId));
      }
      if (typeof query.date === 'string') {
        res = res.filter((c) => c.date === query.date);
      } else if (query.date && typeof query.date === 'object') {
        if (query.date.$gte) res = res.filter((c) => c.date >= query.date.$gte);
        if (query.date.$lte) res = res.filter((c) => c.date <= query.date.$lte);
      }
      return wrapQuery(res);
    };

    CheckIn.findOne = (query = {}) => {
      const found =
        checkInsStore.find(
          (c) =>
            String(c.habitId) === String(query.habitId) && c.date === query.date
        ) || null;
      return wrapQuery(found);
    };

    CheckIn.create = async (payload) => {
      const dup = checkInsStore.find(
        (c) =>
          String(c.habitId) === String(payload.habitId) &&
          c.date === payload.date
      );
      if (dup) {
        const e = new Error('Duplicate key');
        e.code = 11000;
        throw e;
      }
      const doc = {
        _id: new mongoose.Types.ObjectId(),
        ...payload,
        createdAt: new Date(),
      };
      checkInsStore.push(doc);
      return doc;
    };

    CheckIn.findOneAndDelete = async (query = {}) => {
      const idx = checkInsStore.findIndex(
        (c) =>
          String(c.habitId) === String(query.habitId) && c.date === query.date
      );
      if (idx === -1) return null;
      const [removed] = checkInsStore.splice(idx, 1);
      return removed;
    };

    CheckIn.deleteMany = async (query = {}) => {
      for (let i = checkInsStore.length - 1; i >= 0; i -= 1) {
        if (String(checkInsStore[i].habitId) === String(query.habitId)) {
          checkInsStore.splice(i, 1);
        }
      }
    };

    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}/api`;
  });

  after(async () => {
    Object.assign(Habit, {
      find: originals.habitFind,
      findById: originals.habitFindById,
      create: originals.habitCreate,
      findByIdAndUpdate: originals.habitFindByIdAndUpdate,
      findByIdAndDelete: originals.habitFindByIdAndDelete,
    });
    Object.assign(CheckIn, {
      find: originals.checkInFind,
      findOne: originals.checkInFindOne,
      create: originals.checkInCreate,
      findOneAndDelete: originals.checkInFindOneAndDelete,
      deleteMany: originals.checkInDeleteMany,
    });
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  async function apiFetch(path, options = {}) {
    const res = await fetch(`${baseUrl}${path}`, {
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options,
    });
    const body = await res.json();
    return { status: res.status, body };
  }

  let habitId;
  const today = '2026-12-10';
  const yesterday = addDays(today, -1);

  it('GET /api/health returns 200 ok', async () => {
    const { status, body } = await apiFetch('/health');
    assert.equal(status, 200);
    assert.equal(body.status, 'ok');
  });

  it('POST /api/habits validates and creates a habit', async () => {
    const bad = await apiFetch('/habits', {
      method: 'POST',
      body: JSON.stringify({ name: '' }),
    });
    assert.equal(bad.status, 400);

    const { status, body } = await apiFetch('/habits', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Hydrate',
        description: '500ml water',
        category: 'Health',
        frequency: 'daily',
        targetDays: [0, 1, 2, 3, 4, 5, 6],
        color: '#06b6d4',
      }),
    });
    assert.equal(status, 201);
    assert.equal(body.habit.name, 'Hydrate');
    habitId = body.habit._id;
  });

  it('GET /api/habits, GET /api/habits/:id, PUT /api/habits/:id work and handle bad/missing IDs', async () => {
    const all = await apiFetch(`/habits?date=${today}`);
    assert.equal(all.status, 200);
    assert.equal(all.body.habits.length, 1);

    const one = await apiFetch(`/habits/${habitId}?date=${today}`);
    assert.equal(one.status, 200);
    assert.equal(one.body.habit.name, 'Hydrate');

    const badId = await apiFetch('/habits/invalid-id');
    assert.equal(badId.status, 400);

    const missing = await apiFetch('/habits/650000000000000000000000');
    assert.equal(missing.status, 404);

    const updated = await apiFetch(`/habits/${habitId}`, {
      method: 'PUT',
      body: JSON.stringify({ name: 'Morning Hydration' }),
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.habit.name, 'Morning Hydration');
  });

  it('POST/DELETE checkins prevent duplicates and update streaks', async () => {
    const c1 = await apiFetch(`/habits/${habitId}/checkins`, {
      method: 'POST',
      body: JSON.stringify({ date: yesterday, referenceDate: today }),
    });
    assert.equal(c1.status, 201);

    const c2 = await apiFetch(`/habits/${habitId}/checkins`, {
      method: 'POST',
      body: JSON.stringify({ date: today, referenceDate: today }),
    });
    assert.equal(c2.status, 201);
    assert.equal(c2.body.habit.currentStreak, 2);
    assert.equal(c2.body.habit.completedToday, true);

    const dup = await apiFetch(`/habits/${habitId}/checkins`, {
      method: 'POST',
      body: JSON.stringify({ date: today, referenceDate: today }),
    });
    assert.equal(dup.status, 409);

    const list = await apiFetch(`/checkins?habitId=${habitId}&month=2026-12`);
    assert.equal(list.status, 200);
    assert.equal(list.body.count, 2);

    const del = await apiFetch(
      `/habits/${habitId}/checkins/${today}?referenceDate=${today}`,
      { method: 'DELETE' }
    );
    assert.equal(del.status, 200);
    assert.equal(del.body.habit.completedToday, false);
    assert.equal(del.body.habit.currentStreak, 1);
  });

  it('GET /api/analytics computes metrics and DELETE /api/habits/:id cascades', async () => {
    const analytics = await apiFetch(`/analytics?date=${today}&days=7`);
    assert.equal(analytics.status, 200);
    assert.equal(analytics.body.summary.totalHabits, 1);
    assert.equal(analytics.body.summary.totalCheckIns, 1);
    assert.equal(analytics.body.weeklyChart.length, 7);

    const del = await apiFetch(`/habits/${habitId}`, { method: 'DELETE' });
    assert.equal(del.status, 200);
    assert.equal(checkInsStore.length, 0);

    const unknownRoute = await apiFetch('/non-existent');
    assert.equal(unknownRoute.status, 404);
  });
});
