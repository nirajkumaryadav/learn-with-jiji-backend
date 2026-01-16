/**
 * Jiji Service
 * Handles the core logic for processing queries and generating responses
 */

const { supabase, supabaseAdmin } = require('../config/supabase');
const { RESOURCE_TYPES } = require('../config/constants');

/**
 * Mocked AI responses for common topics
 * In production, this would be replaced with actual AI integration
 */
const MOCKED_RESPONSES = {
  rag: {
    text: `**Retrieval-Augmented Generation (RAG)** combines search with large language models to improve the accuracy of generated answers by providing relevant information from external data sources.

**Key Points:**
• **Retrieves data from external sources** - RAG first searches a knowledge base or document store to find relevant information
• **Uses a language model to generate answers** - The retrieved information is then used as context for the LLM to generate accurate responses
• **Enhances the accuracy of responses** - By grounding responses in actual data, RAG reduces hallucinations and improves factual accuracy

**How RAG Works:**
1. User submits a query
2. System retrieves relevant documents from the knowledge base
3. Retrieved context is combined with the query
4. LLM generates a response based on the enriched context

RAG is particularly useful for enterprise applications where accuracy and up-to-date information are critical.`,
    keywords: ['rag', 'retrieval', 'augmented', 'generation']
  },
  'machine learning': {
    text: `**Machine Learning (ML)** is a subset of artificial intelligence that enables systems to learn and improve from experience without being explicitly programmed.

**Types of Machine Learning:**
• **Supervised Learning** - Learning from labeled data (classification, regression)
• **Unsupervised Learning** - Finding patterns in unlabeled data (clustering, dimensionality reduction)
• **Reinforcement Learning** - Learning through trial and error with rewards

**Common Applications:**
- Image and speech recognition
- Recommendation systems
- Fraud detection
- Natural language processing`,
    keywords: ['machine learning', 'ml', 'ai', 'artificial intelligence']
  },
  'neural network': {
    text: `**Neural Networks** are computing systems inspired by biological neural networks that constitute animal brains.

**Key Components:**
• **Neurons (Nodes)** - Basic computational units
• **Layers** - Input, hidden, and output layers
• **Weights & Biases** - Learnable parameters
• **Activation Functions** - Non-linear transformations

**Popular Architectures:**
- CNN (Convolutional Neural Networks) - For images
- RNN (Recurrent Neural Networks) - For sequences
- Transformers - For language models`,
    keywords: ['neural', 'network', 'deep learning', 'cnn', 'rnn']
  },
  'prompt engineering': {
    text: `**Prompt Engineering** is the practice of crafting effective inputs for large language models to achieve desired outputs.

**Best Practices:**
• **Be specific and clear** - Provide detailed instructions
• **Use examples** - Show the model what you expect
• **Set context** - Define the role and scenario
• **Iterate and refine** - Test and improve prompts

**Techniques:**
- Zero-shot prompting
- Few-shot prompting
- Chain-of-thought prompting
- Role-based prompting`,
    keywords: ['prompt', 'engineering', 'llm', 'chatgpt', 'gpt']
  }
};

/**
 * Default response when no specific match is found
 */
const DEFAULT_RESPONSE = {
  text: `I understand you're asking about that topic. While I'm still learning about this specific subject, I can help you explore related AI and machine learning concepts.

**What I can help with:**
• Retrieval-Augmented Generation (RAG)
• Machine Learning fundamentals
• Neural Networks and Deep Learning
• Prompt Engineering

Feel free to ask about any of these topics!`
};

class JijiService {
  /**
   * Process a user query and return a response with relevant resources
   * @param {string} queryText - The user's query
   * @param {string|null} userId - The authenticated user's ID (optional)
   * @returns {Object} - Response containing answer and resources
   */
  async processQuery(queryText, userId = null) {
    const normalizedQuery = queryText.toLowerCase().trim();

    // 1. Generate response text (mocked AI)
    const responseText = this.generateResponse(normalizedQuery);

    // 2. Search for relevant resources in Supabase
    const resources = await this.searchResources(normalizedQuery);

    // 3. Log the query (if possible)
    const queryId = await this.logQuery(queryText, responseText, resources, userId);

    // 4. Format and return the response
    return {
      queryId,
      answer: {
        text: responseText,
        generatedAt: new Date().toISOString()
      },
      resources: this.formatResources(resources),
      metadata: {
        resourceCount: resources.length,
        processingTime: Date.now()
      }
    };
  }

  /**
   * Generate a response based on the query (mocked AI)
   * @param {string} query - Normalized query text
   * @returns {string} - Generated response
   */
  generateResponse(query) {
    // Check for keyword matches in mocked responses
    for (const [topic, response] of Object.entries(MOCKED_RESPONSES)) {
      if (response.keywords.some(keyword => query.includes(keyword))) {
        return response.text;
      }
    }

    return DEFAULT_RESPONSE.text;
  }

  /**
   * Search for relevant resources in Supabase
   * @param {string} query - Search query
   * @returns {Array} - Array of matching resources
   */
  async searchResources(query) {
    try {
      // Try using the custom search function first
      const { data: searchResults, error: searchError } = await supabase
        .rpc('search_resources', { 
          search_query: query, 
          limit_count: 10 
        });

      if (!searchError && searchResults && searchResults.length > 0) {
        return searchResults;
      }

      // Fallback: Simple keyword matching
      const { data, error } = await supabase
        .from('resources')
        .select('id, title, description, type, url, storage_path, tags')
        .eq('is_public', true)
        .or(`title.ilike.%${query}%,description.ilike.%${query}%`)
        .limit(10);

      if (error) {
        console.error('Resource search error:', error);
        return [];
      }

      return data || [];
    } catch (error) {
      console.error('Search error:', error);
      return [];
    }
  }

  /**
   * Log the query to the database
   * @param {string} queryText - Original query
   * @param {string} responseText - Generated response
   * @param {Array} resources - Matched resources
   * @param {string|null} userId - User ID if authenticated
   * @returns {string|null} - Query ID or null
   */
  async logQuery(queryText, responseText, resources, userId) {
    try {
      const resourceIds = resources.map(r => r.id);
      
      // Use admin client if available to bypass RLS for logging
      const client = supabaseAdmin || supabase;
      
      const { data, error } = await client
        .from('queries')
        .insert({
          query_text: queryText,
          response_text: responseText,
          matched_resource_ids: resourceIds,
          user_id: userId
        })
        .select('id')
        .single();

      if (error) {
        console.error('Query logging error:', error);
        return null;
      }

      return data?.id;
    } catch (error) {
      console.error('Query logging error:', error);
      return null;
    }
  }

  /**
   * Format resources for API response
   * @param {Array} resources - Raw resources from database
   * @returns {Object} - Formatted resources grouped by type
   */
  formatResources(resources) {
    const formatted = {
      presentations: [],
      videos: [],
      other: []
    };

    for (const resource of resources) {
      const item = {
        id: resource.id,
        title: resource.title,
        description: resource.description,
        url: resource.url || resource.storage_path,
        tags: resource.tags || []
      };

      switch (resource.type) {
        case RESOURCE_TYPES.PPT:
          formatted.presentations.push({
            ...item,
            type: 'PowerPoint Presentation',
            action: 'Open'
          });
          break;
        case RESOURCE_TYPES.VIDEO:
          formatted.videos.push({
            ...item,
            type: 'Video',
            action: 'Watch'
          });
          break;
        default:
          formatted.other.push({
            ...item,
            type: resource.type
          });
      }
    }

    return formatted;
  }

  /**
   * Get resource by ID
   * @param {string} resourceId - Resource UUID
   * @returns {Object|null} - Resource or null
   */
  async getResourceById(resourceId) {
    const { data, error } = await supabase
      .from('resources')
      .select('*')
      .eq('id', resourceId)
      .single();

    if (error) {
      console.error('Get resource error:', error);
      return null;
    }

    return data;
  }

  /**
   * Submit feedback for a query
   * @param {string} queryId - Query UUID
   * @param {number} rating - Rating 1-5
   * @param {string|null} userId - User ID
   * @returns {boolean} - Success status
   */
  async submitFeedback(queryId, rating, userId) {
    try {
      const client = supabaseAdmin || supabase;
      
      const { error } = await client
        .from('queries')
        .update({ feedback_rating: rating })
        .eq('id', queryId)
        .eq('user_id', userId);

      return !error;
    } catch (error) {
      console.error('Feedback submission error:', error);
      return false;
    }
  }
}

module.exports = new JijiService();
