const mongoose = require('mongoose');
const { AppError } = require('./errorMiddleware');

const validateObjectId = (paramName = 'id') => (req, res, next) => {
  const value = req.params[paramName];
  if (!mongoose.Types.ObjectId.isValid(value)) {
    return next(new AppError(`Invalid ${paramName}: "${value}"`, 400));
  }
  return next();
};

module.exports = validateObjectId;
