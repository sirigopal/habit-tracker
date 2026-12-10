const Habit = require('../models/Habit');
const CheckIn = require('../models/CheckIn');
const { AppError } = require('../middleware/errorMiddleware');
const { resolveReferenceDate } = require('../utils/dateUtils');
const { computeHabitStats } = require('../utils/streakUtils');

const pickHabitFields = (body) => {
  const allowed = {};
  if (body.name !== undefined) allowed.name = body.name;
  if (body.description !== undefined) allowed.description = body.description;
  if (body.category !== undefined) allowed.category = body.category;
  if (body.frequency !== undefined) allowed.frequency = body.frequency;
  if (body.targetDays !== undefined) allowed.targetDays = body.targetDays;
  if (body.color !== undefined) allowed.color = body.color;
  return allowed;
};

// GET /api/habits
const getHabits = async (req, res, next) => {
  try {
    const referenceDate = resolveReferenceDate(req.query.date);
    const filter = {};
    if (req.query.category && req.query.category !== 'All') {
      filter.category = req.query.category;
    }

    const habits = await Habit.find(filter).sort({ createdAt: -1 }).lean();
    const habitIds = habits.map((h) => h._id);

    const checkIns = habitIds.length
      ? await CheckIn.find({ habitId: { $in: habitIds }, completed: true }).lean()
      : [];

    const checkInsByHabit = new Map();
    for (const ci of checkIns) {
      const key = String(ci.habitId);
      if (!checkInsByHabit.has(key)) {
        checkInsByHabit.set(key, []);
      }
      checkInsByHabit.get(key).push(ci);
    }

    const enrichedHabits = habits.map((habit) =>
      computeHabitStats(
        habit,
        checkInsByHabit.get(String(habit._id)) || [],
        referenceDate
      )
    );

    res.json({
      success: true,
      referenceDate,
      count: enrichedHabits.length,
      habits: enrichedHabits,
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/habits/:id
const getHabitById = async (req, res, next) => {
  try {
    const referenceDate = resolveReferenceDate(req.query.date);
    const habit = await Habit.findById(req.params.id).lean();

    if (!habit) {
      return next(new AppError('Habit not found', 404));
    }

    const checkIns = await CheckIn.find({ habitId: habit._id })
      .sort({ date: -1 })
      .lean();

    const enrichedHabit = computeHabitStats(habit, checkIns, referenceDate);

    res.json({
      success: true,
      habit: enrichedHabit,
      checkIns,
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/habits
const createHabit = async (req, res, next) => {
  try {
    const payload = pickHabitFields(req.body);
    if (!payload.name || !String(payload.name).trim()) {
      return next(new AppError('Habit name is required', 400));
    }

    const habit = await Habit.create(payload);
    const referenceDate = resolveReferenceDate(req.query.date);
    const enrichedHabit = computeHabitStats(habit, [], referenceDate);

    res.status(201).json({
      success: true,
      message: 'Habit created successfully',
      habit: enrichedHabit,
    });
  } catch (err) {
    next(err);
  }
};

// PUT /api/habits/:id
const updateHabit = async (req, res, next) => {
  try {
    const payload = pickHabitFields(req.body);
    if (Object.keys(payload).length === 0) {
      return next(new AppError('No valid fields provided for update', 400));
    }

    const habit = await Habit.findByIdAndUpdate(req.params.id, payload, {
      new: true,
      runValidators: true,
    }).lean();

    if (!habit) {
      return next(new AppError('Habit not found', 404));
    }

    const checkIns = await CheckIn.find({ habitId: habit._id, completed: true }).lean();
    const referenceDate = resolveReferenceDate(req.query.date);
    const enrichedHabit = computeHabitStats(habit, checkIns, referenceDate);

    res.json({
      success: true,
      message: 'Habit updated successfully',
      habit: enrichedHabit,
    });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/habits/:id
const deleteHabit = async (req, res, next) => {
  try {
    const habit = await Habit.findByIdAndDelete(req.params.id);

    if (!habit) {
      return next(new AppError('Habit not found', 404));
    }

    await CheckIn.deleteMany({ habitId: habit._id });

    res.json({
      success: true,
      message: 'Habit deleted successfully',
      deletedId: req.params.id,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getHabits,
  getHabitById,
  createHabit,
  updateHabit,
  deleteHabit,
};
