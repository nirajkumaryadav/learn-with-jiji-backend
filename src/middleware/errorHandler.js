/**
 * Error Handling Middleware
 * Centralized error handling for the application
 */

const { sendError } = require('../utils/responseHelper');
const { AppError } = require('../utils/errors');

/**
 * Global error handler middleware
 */
const errorHandler = (err, req, res, next) => {
  console.error('Error:', {
    message: err.message,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
    code: err.code
  });

  // Handle operational errors (expected errors)
  if (err instanceof AppError) {
    return sendError(
      res,
      err.message,
      err.statusCode,
      err.code,
      err.details
    );
  }

  // Handle validation errors from express-validator
  if (err.array && typeof err.array === 'function') {
    return sendError(
      res,
      'Validation failed',
      400,
      'VALIDATION_ERROR',
      err.array()
    );
  }

  // Handle JSON parsing errors
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return sendError(
      res,
      'Invalid JSON in request body',
      400,
      'INVALID_JSON'
    );
  }

  // Handle Supabase errors
  if (err.code && err.code.startsWith('PGRST')) {
    return sendError(
      res,
      'Database operation failed',
      500,
      err.code
    );
  }

  // Default error response for unexpected errors
  const statusCode = err.statusCode || 500;
  const message = process.env.NODE_ENV === 'production'
    ? 'An unexpected error occurred'
    : err.message;

  return sendError(
    res,
    message,
    statusCode,
    'INTERNAL_ERROR'
  );
};

/**
 * 404 Not Found handler
 */
const notFoundHandler = (req, res) => {
  return sendError(
    res,
    `Route ${req.method} ${req.originalUrl} not found`,
    404,
    'ROUTE_NOT_FOUND'
  );
};

module.exports = {
  errorHandler,
  notFoundHandler
};
