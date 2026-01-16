/**
 * Authentication Routes
 * Handles user signup, signin, and signout
 */

const express = require('express');
const router = express.Router();
const { body } = require('express-validator');

const authService = require('../services/authService');
const { requireAuth } = require('../middleware/auth');
const { validate } = require('../middleware/validation');
const { sendSuccess, sendError } = require('../utils/responseHelper');

/**
 * Validation rules for signup/signin
 */
const authValidation = [
  body('email')
    .exists({ checkFalsy: true })
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email')
    .normalizeEmail(),

  body('password')
    .exists({ checkFalsy: true })
    .withMessage('Password is required')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters')
];

/**
 * POST /api/auth/signup
 * Register a new user
 */
router.post(
  '/signup',
  authValidation,
  body('fullName')
    .optional()
    .isString()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Full name must be between 2 and 100 characters'),
  validate,
  async (req, res, next) => {
    try {
      const { email, password, fullName } = req.body;

      const result = await authService.signUp(email, password, {
        full_name: fullName
      });

      if (!result.success) {
        return sendError(
          res,
          result.error,
          400,
          'SIGNUP_FAILED'
        );
      }

      return sendSuccess(
        res,
        {
          user: {
            id: result.user?.id,
            email: result.user?.email
          },
          session: result.session ? {
            accessToken: result.session.access_token,
            refreshToken: result.session.refresh_token,
            expiresAt: result.session.expires_at
          } : null
        },
        'User registered successfully. Please check your email for verification.',
        201
      );
    } catch (error) {
      next(error);
    }
  }
);

/**
 * POST /api/auth/signin
 * Authenticate an existing user
 */
router.post(
  '/signin',
  authValidation,
  validate,
  async (req, res, next) => {
    try {
      const { email, password } = req.body;

      const result = await authService.signIn(email, password);

      if (!result.success) {
        return sendError(
          res,
          result.error,
          401,
          'SIGNIN_FAILED'
        );
      }

      return sendSuccess(
        res,
        {
          user: {
            id: result.user.id,
            email: result.user.email
          },
          session: {
            accessToken: result.session.access_token,
            refreshToken: result.session.refresh_token,
            expiresAt: result.session.expires_at
          }
        },
        'Signed in successfully'
      );
    } catch (error) {
      next(error);
    }
  }
);

/**
 * POST /api/auth/signout
 * Sign out the current user
 */
router.post(
  '/signout',
  requireAuth,
  async (req, res, next) => {
    try {
      const result = await authService.signOut();

      if (!result.success) {
        return sendError(
          res,
          result.error,
          400,
          'SIGNOUT_FAILED'
        );
      }

      return sendSuccess(
        res,
        null,
        'Signed out successfully'
      );
    } catch (error) {
      next(error);
    }
  }
);

/**
 * GET /api/auth/me
 * Get current user profile
 */
router.get(
  '/me',
  requireAuth,
  async (req, res, next) => {
    try {
      const profile = await authService.getProfile(req.userId);

      return sendSuccess(
        res,
        {
          user: req.user,
          profile
        },
        'Profile retrieved successfully'
      );
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;
