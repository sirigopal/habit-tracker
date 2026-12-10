const express = require('express');
const validateObjectId = require('../middleware/validateObjectId');
const {
  getHabits,
  getHabitById,
  createHabit,
  updateHabit,
  deleteHabit,
} = require('../controllers/habitController');
const {
  createCheckIn,
  deleteCheckIn,
} = require('../controllers/checkInController');

const router = express.Router();

router.route('/').get(getHabits).post(createHabit);

router
  .route('/:id')
  .all(validateObjectId('id'))
  .get(getHabitById)
  .put(updateHabit)
  .delete(deleteHabit);

router.post('/:id/checkins', validateObjectId('id'), createCheckIn);
router.delete('/:id/checkins/:date', validateObjectId('id'), deleteCheckIn);

module.exports = router;
