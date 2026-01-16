/**
 * Routes Index
 * Central routing configuration
 */

const express = require('express');
const router = express.Router();

const jijiRoutes = require('./jiji');
const authRoutes = require('./auth');

// Mount route modules
router.use('/', jijiRoutes);      // Main Jiji endpoints
router.use('/auth', authRoutes);  // Authentication endpoints

module.exports = router;
