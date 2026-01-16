
const authService = require('../services/authService');
const { AuthenticationError } = require('../utils/errors');
const { sendError } = require('../utils/responseHelper');

/**
 * Middleware to authenticate requests
 * Extracts JWT from Authorization header and validates it
 * 
 * @param {boolean} required - If true, rejects unauthenticated requests
 */
const authenticate = (required = true) => {
  return async (req, res, next) => {
    try {
      const authHeader = req.headers.authorization;
      
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        if (required) {
          return sendError(
            res,
            'Authentication required. Please provide a valid Bearer token.',
            401,
            'AUTHENTICATION_REQUIRED'
          );
        }
        req.user = null;
        return next();
      }

      const token = authHeader.substring(7);

      const user = await authService.verifyToken(token);

      if (!user) {
        if (required) {
          return sendError(
            res,
            'Invalid or expired token',
            401,
            'INVALID_TOKEN'
          );
        }
        req.user = null;
        return next();
      }

      req.user = user;
      req.userId = user.id;
      
      next();
    } catch (error) {
      console.error('Authentication error:', error);
      return sendError(
        res,
        'Authentication failed',
        401,
        'AUTHENTICATION_ERROR'
      );
    }
  };
};


const optionalAuth = authenticate(false);

const requireAuth = authenticate(true);

module.exports = {
  authenticate,
  optionalAuth,
  requireAuth
};
