/**
 * Learn with Jiji - Backend Server
 * Main entry point for the Express application
 */

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const routes = require('./routes');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');

// Initialize Express app
const app = express();
const PORT = process.env.PORT || 3000;

// ===========================================
// MIDDLEWARE
// ===========================================

// Security headers
app.use(helmet());

// CORS configuration
app.use(cors({
  origin: process.env.NODE_ENV === 'production' 
    ? process.env.ALLOWED_ORIGINS?.split(',') 
    : '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true
}));

// Request logging
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// Body parsing
app.use(express.json({ limit: '10kb' })); // Limit body size for security
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// ===========================================
// ROUTES
// ===========================================

// API routes
app.use('/api', routes);

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    name: 'Learn with Jiji API',
    version: '1.0.0',
    description: 'AI-powered learning companion backend service',
    endpoints: {
      askJiji: 'POST /api/ask-jiji',
      health: 'GET /api/health',
      auth: {
        signup: 'POST /api/auth/signup',
        signin: 'POST /api/auth/signin',
        signout: 'POST /api/auth/signout',
        me: 'GET /api/auth/me'
      }
    },
    documentation: 'See README.md for full API documentation'
  });
});

// ===========================================
// ERROR HANDLING
// ===========================================

// 404 handler - must be before error handler
app.use(notFoundHandler);

// Global error handler - must be last
app.use(errorHandler);

// ===========================================
// SERVER STARTUP
// ===========================================

// Only start server if not in test mode
if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`
╔═══════════════════════════════════════════════════════╗
║                                                       ║
║   🤖 Learn with Jiji - Backend Server                 ║
║                                                       ║
║   Server running on port ${PORT}                         ║
║   Environment: ${process.env.NODE_ENV || 'development'}                       ║
║                                                       ║
║   Endpoints:                                          ║
║   • POST /api/ask-jiji - Query Jiji                   ║
║   • GET  /api/health   - Health check                 ║
║   • POST /api/auth/*   - Authentication               ║
║                                                       ║
╚═══════════════════════════════════════════════════════╝
    `);
  });
}

// Export for testing
module.exports = app;
