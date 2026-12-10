const express = require('express');
const { getCheckIns } = require('../controllers/checkInController');

const router = express.Router();

router.get('/', getCheckIns);

module.exports = router;
