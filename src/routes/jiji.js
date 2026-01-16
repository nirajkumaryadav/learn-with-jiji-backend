/**
 * Jiji Routes
 * Main API routes for the Learn with Jiji learning companion
 */

const express = require('express');
const router = express.Router();

const jijiService = require('../services/jijiService');
const { optionalAuth, requireAuth } = require('../middleware/auth');
const { askJijiValidation, feedbackValidation, resourceValidation, validate } = require('../middleware/validation');
const { sendSuccess, sendError } = require('../utils/responseHelper');

/**
 * POST /api/ask-jiji
 * Main endpoint for querying Jiji
 * 
 * Request body:
 * {
 *   "query": "Explain RAG",
 *   "sessionId": "uuid" (optional),
 *   "context": {} (optional)
 * }
 * 
 * Response:
 * {
 *   "success": true,
 *   "data": {
 *     "queryId": "uuid",
 *     "answer": {
 *       "text": "RAG explanation...",
 *       "generatedAt": "ISO timestamp"
 *     },
 *     "resources": {
 *       "presentations": [...],
 *       "videos": [...],
 *       "other": [...]
 *     },
 *     "metadata": {
 *       "resourceCount": 2,
 *       "processingTime": 1234567890
 *     }
 *   }
 * }
 */
router.post(
  '/ask-jiji',
  optionalAuth, // Auth is optional - allows both authenticated and anonymous queries
  askJijiValidation,
  validate,
  async (req, res, next) => {
    try {
      const { query, sessionId, context } = req.body;
      const userId = req.userId || null;

      // Process the query through Jiji service
      const response = await jijiService.processQuery(query, userId);

      return sendSuccess(
        res,
        response,
        'Query processed successfully',
        200
      );
    } catch (error) {
      next(error);
    }
  }
);

/**
 * GET /api/resources/:resourceId
 * Get a specific resource by ID
 */
router.get(
  '/resources/:resourceId',
  optionalAuth,
  resourceValidation,
  validate,
  async (req, res, next) => {
    try {
      const { resourceId } = req.params;
      
      const resource = await jijiService.getResourceById(resourceId);

      if (!resource) {
        return sendError(
          res,
          'Resource not found',
          404,
          'RESOURCE_NOT_FOUND'
        );
      }

      return sendSuccess(res, resource, 'Resource retrieved successfully');
    } catch (error) {
      next(error);
    }
  }
);

/**
 * POST /api/queries/:queryId/feedback
 * Submit feedback for a query response
 * Requires authentication
 */
router.post(
  '/queries/:queryId/feedback',
  requireAuth,
  feedbackValidation,
  validate,
  async (req, res, next) => {
    try {
      const { queryId } = req.params;
      const { rating } = req.body;
      const userId = req.userId;

      const success = await jijiService.submitFeedback(queryId, rating, userId);

      if (!success) {
        return sendError(
          res,
          'Failed to submit feedback',
          400,
          'FEEDBACK_FAILED'
        );
      }

      return sendSuccess(
        res,
        { queryId, rating },
        'Feedback submitted successfully'
      );
    } catch (error) {
      next(error);
    }
  }
);

/**
 * GET /api/health
 * Health check endpoint
 */
router.get('/health', (req, res) => {
  return sendSuccess(
    res,
    {
      status: 'healthy',
      service: 'learn-with-jiji-backend',
      version: '1.0.0',
      timestamp: new Date().toISOString()
    },
    'Service is healthy'
  );
});

module.exports = router;
