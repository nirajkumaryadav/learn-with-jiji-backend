/**
 * Application Constants
 */

module.exports = {
  // Resource types supported by Jiji
  RESOURCE_TYPES: {
    PPT: 'ppt',
    VIDEO: 'video',
    IMAGE: 'image',
    TEXT: 'text'
  },

  // Query validation
  QUERY_CONSTRAINTS: {
    MIN_LENGTH: 2,
    MAX_LENGTH: 500
  },

  // Pagination defaults
  PAGINATION: {
    DEFAULT_LIMIT: 10,
    MAX_LIMIT: 50
  },

  // Storage buckets
  STORAGE_BUCKETS: {
    RESOURCES: 'resources'
  }
};
