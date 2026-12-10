const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });
const mongoose = require('mongoose');
const { connectDB } = require('./config/db');
const Habit = require('./models/Habit');
const CheckIn = require('./models/CheckIn');
const { addDays, formatLocalDate, getDayOfWeek } = require('./utils/dateUtils');

const SAMPLE_HABITS = [
  {
    name: 'Morning Hydration & Electrolytes',
    description: 'Drink 500ml of water within 15 minutes of waking up.',
    category: 'Health',
    frequency: 'daily',
    targetDays: [0, 1, 2, 3, 4, 5, 6],
    color: '#06b6d4',
    streakDaysBack: 11,
    missPattern: [13, 21, 28],
  },
  {
    name: '45-Minute Strength & Mobility',
    description: 'Resistance training or focused mobility session.',
    category: 'Fitness',
    frequency: 'custom',
    targetDays: [1, 2, 4, 5, 6],
    color: '#10b981',
    streakDaysBack: 7,
    missPattern: [10, 17, 24, 31],
  },
  {
    name: 'Deep Focus Study Block',
    description: '90 minutes of distraction-free learning or system design practice.',
    category: 'Study',
    frequency: 'custom',
    targetDays: [1, 2, 3, 4, 5],
    color: '#6366f1',
    streakDaysBack: 9,
    missPattern: [14, 19, 27],
  },
  {
    name: 'Zero-Inbox Daily Review',
    description: 'Clear tasks, prioritize top 3 outcomes, and prep tomorrow.',
    category: 'Productivity',
    frequency: 'daily',
    targetDays: [0, 1, 2, 3, 4, 5, 6],
    color: '#f59e0b',
    streakDaysBack: 5,
    missPattern: [6, 12, 18, 25, 30],
  },
  {
    name: 'Evening Reading (25 Pages)',
    description: 'Read non-fiction or literature before screens off.',
    category: 'Personal',
    frequency: 'daily',
    targetDays: [0, 1, 2, 3, 4, 5, 6],
    color: '#8b5cf6',
    streakDaysBack: 14,
    missPattern: [16, 22, 29],
  },
  {
    name: 'Digital Sunset at 10 PM',
    description: 'Put phone on charger outside bedroom and wind down.',
    category: 'Lifestyle',
    frequency: 'daily',
    targetDays: [0, 1, 2, 3, 4, 5, 6],
    color: '#ec4899',
    streakDaysBack: 3,
    missPattern: [4, 8, 11, 15, 20, 26],
  },
];

async function seed() {
  const force = process.argv.includes('--force');

  try {
    await connectDB();

    const existingCount = await Habit.countDocuments();
    if (existingCount > 0 && !force) {
      console.log(
        `Database already contains ${existingCount} habit(s). Skipping seed (use --force to reset and reseed).`
      );
      await mongoose.connection.close();
      return;
    }

    if (force) {
      await CheckIn.deleteMany({});
      await Habit.deleteMany({});
      console.log('Cleared existing habits and check-ins.');
    }

    const todayStr = formatLocalDate(new Date());
    const createdAtDate = new Date();
    createdAtDate.setDate(createdAtDate.getDate() - 35);

    const habitDocs = await Habit.insertMany(
      SAMPLE_HABITS.map(({ streakDaysBack, missPattern, ...habitData }) => ({
        ...habitData,
        createdAt: createdAtDate,
        updatedAt: createdAtDate,
      }))
    );

    const checkInPayload = [];

    habitDocs.forEach((habitDoc, idx) => {
      const template = SAMPLE_HABITS[idx];
      const targetSet = new Set(habitDoc.targetDays);
      const missSet = new Set(template.missPattern);

      // Generate 35 days of history (leaving today pending for half the habits so Dashboard feels live)
      const startOffset = idx < 3 ? 0 : 1; // first 3 habits checked in today, other 3 pending today
      for (let daysAgo = startOffset; daysAgo <= 34; daysAgo += 1) {
        const dateStr = addDays(todayStr, -daysAgo);
        const dow = getDayOfWeek(dateStr);

        if (!targetSet.has(dow)) continue;

        if (daysAgo <= template.streakDaysBack || !missSet.has(daysAgo)) {
          checkInPayload.push({
            habitId: habitDoc._id,
            date: dateStr,
            completed: true,
          });
        }
      }
    });

    if (checkInPayload.length > 0) {
      await CheckIn.insertMany(checkInPayload, { ordered: false });
    }

    console.log(
      `Seeded ${habitDocs.length} sample habits and ${checkInPayload.length} historical check-ins.`
    );
  } catch (err) {
    console.error('Seed error:', err);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
}

seed();
