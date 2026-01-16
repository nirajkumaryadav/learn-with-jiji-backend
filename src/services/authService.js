/**
 * Authentication Service
 * Handles Supabase Auth operations
 */

const { supabase, supabaseAdmin } = require('../config/supabase');

class AuthService {
  /**
   * Verify a JWT token and get user information
   * @param {string} token - JWT token from Authorization header
   * @returns {Object|null} - User object or null if invalid
   */
  async verifyToken(token) {
    try {
      const { data: { user }, error } = await supabase.auth.getUser(token);

      if (error || !user) {
        return null;
      }

      return user;
    } catch (error) {
      console.error('Token verification error:', error);
      return null;
    }
  }

  /**
   * Sign up a new user
   * @param {string} email - User email
   * @param {string} password - User password
   * @param {Object} metadata - Additional user metadata
   * @returns {Object} - Result with user or error
   */
  async signUp(email, password, metadata = {}) {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: metadata
        }
      });

      if (error) {
        return { success: false, error: error.message };
      }

      return { success: true, user: data.user, session: data.session };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Sign in a user
   * @param {string} email - User email
   * @param {string} password - User password
   * @returns {Object} - Result with session or error
   */
  async signIn(email, password) {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      });

      if (error) {
        return { success: false, error: error.message };
      }

      return { success: true, user: data.user, session: data.session };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Sign out a user
   * @param {string} token - User's access token
   * @returns {Object} - Result
   */
  async signOut(token) {
    try {
      const { error } = await supabase.auth.signOut();
      
      if (error) {
        return { success: false, error: error.message };
      }

      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Get user profile from profiles table
   * @param {string} userId - User's UUID
   * @returns {Object|null} - Profile or null
   */
  async getProfile(userId) {
    try {
      const client = supabaseAdmin || supabase;
      
      const { data, error } = await client
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (error) {
        return null;
      }

      return data;
    } catch (error) {
      console.error('Get profile error:', error);
      return null;
    }
  }
}

module.exports = new AuthService();
