module.exports = {
  RESOURCE_TYPES: {
    PPT: 'ppt',
    VIDEO: 'video',
    IMAGE: 'image',
    TEXT: 'text'
  },

  QUERY_CONSTRAINTS: {
    MIN_LENGTH: 2,
    MAX_LENGTH: 500
  },

  PAGINATION: {
    DEFAULT_LIMIT: 10,
    MAX_LIMIT: 50
  },

  STORAGE_BUCKETS: {
    RESOURCES: 'resources'
  }
};
