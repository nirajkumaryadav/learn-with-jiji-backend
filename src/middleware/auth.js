/**
 * Authentication Middleware
 * Handles JWT token validation and user authentication
 */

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
      
      // Check for Bearer token
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        if (required) {
          return sendError(
            res,
            'Authentication required. Please provide a valid Bearer token.',
            401,
            'AUTHENTICATION_REQUIRED'
          );
        }
        // If auth is optional, continue without user
        req.user = null;
        return next();
      }

      const token = authHeader.substring(7); // Remove 'Bearer ' prefix

      // Verify token with Supabase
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

      // Attach user to request object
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

/**
 * Middleware that makes authentication optional
 * Populates req.user if valid token is provided, but doesn't reject if missing
 */
const optionalAuth = authenticate(false);

/**
 * Middleware that requires authentication
 * Rejects requests without valid token
 */
const requireAuth = authenticate(true);

module.exports = {
  authenticate,
  optionalAuth,
  requireAuth
};
