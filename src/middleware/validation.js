/**
 * Request Validation Middleware
 * Defines validation rules for API endpoints
 */

const { body, param, query, validationResult } = require('express-validator');
const { QUERY_CONSTRAINTS } = require('../config/constants');
const { sendError } = require('../utils/responseHelper');

/**
 * Validation rules for the ask-jiji endpoint
 */
const askJijiValidation = [
  body('query')
    .exists({ checkFalsy: true })
    .withMessage('Query is required')
    .isString()
    .withMessage('Query must be a string')
    .trim()
    .isLength({ min: QUERY_CONSTRAINTS.MIN_LENGTH })
    .withMessage(`Query must be at least ${QUERY_CONSTRAINTS.MIN_LENGTH} characters`)
    .isLength({ max: QUERY_CONSTRAINTS.MAX_LENGTH })
    .withMessage(`Query must not exceed ${QUERY_CONSTRAINTS.MAX_LENGTH} characters`)
    .escape(), // Basic XSS protection

  body('sessionId')
    .optional()
    .isUUID(4)
    .withMessage('Session ID must be a valid UUID'),

  body('context')
    .optional()
    .isObject()
    .withMessage('Context must be an object')
];

/**
 * Validation rules for feedback endpoint
 */
const feedbackValidation = [
  param('queryId')
    .isUUID(4)
    .withMessage('Query ID must be a valid UUID'),

  body('rating')
    .exists()
    .withMessage('Rating is required')
    .isInt({ min: 1, max: 5 })
    .withMessage('Rating must be between 1 and 5')
];

/**
 * Validation rules for resource endpoint
 */
const resourceValidation = [
  param('resourceId')
    .isUUID(4)
    .withMessage('Resource ID must be a valid UUID')
];

/**
 * Middleware to check validation results
 * Returns errors if validation fails
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    const errorMessages = errors.array().map(err => ({
      field: err.path,
      message: err.msg,
      value: err.value
    }));

    return sendError(
      res,
      'Validation failed',
      400,
      'VALIDATION_ERROR',
      errorMessages
    );
  }

  next();
};

module.exports = {
  askJijiValidation,
  feedbackValidation,
  resourceValidation,
  validate
};
