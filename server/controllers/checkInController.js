const mongoose = require('mongoose');
const Habit = require('../models/Habit');
const CheckIn = require('../models/CheckIn');
const { AppError } = require('../middleware/errorMiddleware');
const {
  formatLocalDate,
  getMonthBounds,
  isValidDateString,
  resolveReferenceDate,
} = require('../utils/dateUtils');
const { computeHabitStats } = require('../utils/streakUtils');

// POST /api/habits/:id/checkins
const createCheckIn = async (req, res, next) => {
  try {
    const habit = await Habit.findById(req.params.id).lean();
    if (!habit) {
      return next(new AppError('Habit not found', 404));
    }

    const date = req.body.date || formatLocalDate(new Date());
    if (!isValidDateString(date)) {
      return next(new AppError('Invalid date format. Expected YYYY-MM-DD', 400));
    }

    const existing = await CheckIn.findOne({ habitId: habit._id, date }).lean();
    if (existing) {
      return next(
        new AppError('Check-in already exists for this habit and date', 409)
      );
    }

    const checkIn = await CheckIn.create({
      habitId: habit._id,
      date,
      completed: true,
    });

    const allCheckIns = await CheckIn.find({
      habitId: habit._id,
      completed: true,
    }).lean();
    const referenceDate = resolveReferenceDate(
      req.body.referenceDate || req.query.referenceDate
    );
    const updatedHabit = computeHabitStats(habit, allCheckIns, referenceDate);

    res.status(201).json({
      success: true,
      message: 'Check-in recorded',
      checkIn,
      habit: updatedHabit,
    });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/habits/:id/checkins/:date
const deleteCheckIn = async (req, res, next) => {
  try {
    const habit = await Habit.findById(req.params.id).lean();
    if (!habit) {
      return next(new AppError('Habit not found', 404));
    }

    const { date } = req.params;
    if (!isValidDateString(date)) {
      return next(new AppError('Invalid date format. Expected YYYY-MM-DD', 400));
    }

    const deleted = await CheckIn.findOneAndDelete({
      habitId: habit._id,
      date,
    });

    if (!deleted) {
      return next(new AppError('Check-in not found for this habit and date', 404));
    }

    const allCheckIns = await CheckIn.find({
      habitId: habit._id,
      completed: true,
    }).lean();
    const referenceDate = resolveReferenceDate(req.query.referenceDate);
    const updatedHabit = computeHabitStats(habit, allCheckIns, referenceDate);

    res.json({
      success: true,
      message: 'Check-in removed',
      date,
      habit: updatedHabit,
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/checkins
const getCheckIns = async (req, res, next) => {
  try {
    const { habitId, date, month, startDate, endDate } = req.query;
    const query = { completed: true };

    if (habitId) {
      if (!mongoose.Types.ObjectId.isValid(habitId)) {
        return next(new AppError(`Invalid habitId: "${habitId}"`, 400));
      }
      query.habitId = habitId;
    }

    if (date) {
      if (!isValidDateString(date)) {
        return next(new AppError('Invalid date format. Expected YYYY-MM-DD', 400));
      }
      query.date = date;
    } else if (month) {
      const bounds = getMonthBounds(month);
      if (!bounds) {
        return next(new AppError('Invalid month format. Expected YYYY-MM', 400));
      }
      query.date = { $gte: bounds.startDate, $lte: bounds.endDate };
    } else if (startDate || endDate) {
      query.date = {};
      if (startDate) {
        if (!isValidDateString(startDate)) {
          return next(new AppError('Invalid startDate format. Expected YYYY-MM-DD', 400));
        }
        query.date.$gte = startDate;
      }
      if (endDate) {
        if (!isValidDateString(endDate)) {
          return next(new AppError('Invalid endDate format. Expected YYYY-MM-DD', 400));
        }
        query.date.$lte = endDate;
      }
    }

    const checkIns = await CheckIn.find(query)
      .sort({ date: -1, createdAt: -1 })
      .populate('habitId', 'name category color frequency targetDays')
      .lean();

    res.json({
      success: true,
      count: checkIns.length,
      checkIns,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createCheckIn,
  deleteCheckIn,
  getCheckIns,
};
