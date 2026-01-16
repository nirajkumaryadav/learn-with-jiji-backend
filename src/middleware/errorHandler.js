
const { sendError } = require('../utils/responseHelper');
const { AppError } = require('../utils/errors');


const errorHandler = (err, req, res, next) => {
  console.error('Error:', {
    message: err.message,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
    code: err.code
  });

  if (err instanceof AppError) {
    return sendError(
      res,
      err.message,
      err.statusCode,
      err.code,
      err.details
    );
  }

  if (err.array && typeof err.array === 'function') {
    return sendError(
      res,
      'Validation failed',
      400,
      'VALIDATION_ERROR',
      err.array()
    );
  }

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return sendError(
      res,
      'Invalid JSON in request body',
      400,
      'INVALID_JSON'
    );
  }

  if (err.code && err.code.startsWith('PGRST')) {
    return sendError(
      res,
      'Database operation failed',
      500,
      err.code
    );
  }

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
