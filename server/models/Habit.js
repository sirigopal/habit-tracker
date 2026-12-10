const mongoose = require('mongoose');

const CATEGORIES = [
  'Health',
  'Fitness',
  'Study',
  'Productivity',
  'Personal',
  'Lifestyle',
];

const FREQUENCIES = ['daily', 'weekly', 'custom'];

const habitSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Habit name is required'],
      trim: true,
      minlength: [1, 'Habit name cannot be empty'],
      maxlength: [100, 'Habit name cannot exceed 100 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [300, 'Description cannot exceed 300 characters'],
      default: '',
    },
    category: {
      type: String,
      enum: {
        values: CATEGORIES,
        message: `Category must be one of: ${CATEGORIES.join(', ')}`,
      },
      default: 'Personal',
    },
    frequency: {
      type: String,
      enum: {
        values: FREQUENCIES,
        message: `Frequency must be one of: ${FREQUENCIES.join(', ')}`,
      },
      default: 'daily',
    },
    targetDays: {
      type: [Number],
      default: [0, 1, 2, 3, 4, 5, 6],
      validate: {
        validator: function (days) {
          if (!Array.isArray(days) || days.length === 0) return false;
          const unique = new Set(days);
          if (unique.size !== days.length) return false;
          return days.every((d) => Number.isInteger(d) && d >= 0 && d <= 6);
        },
        message: 'targetDays must be a non-empty array of unique integers from 0 (Sun) to 6 (Sat)',
      },
    },
    color: {
      type: String,
      trim: true,
      match: [/^#[0-9A-Fa-f]{6}$/, 'Color must be a valid 6-digit hex code (e.g. #6366f1)'],
      default: '#6366f1',
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Habit', habitSchema);
module.exports.CATEGORIES = CATEGORIES;
module.exports.FREQUENCIES = FREQUENCIES;
