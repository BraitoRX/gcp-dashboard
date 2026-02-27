/**
 * Authentication Routes
 * 
 * OAuth 2.0 flow endpoints for Google authentication
 */

import { Router } from 'express';
import crypto from 'crypto';
import { generateAuthUrl, exchangeCodeForTokens, setCredentials, revokeTokens } from '../config/oauth.js';

const router = Router();

/**
 * GET /auth/google
 * Initiates Google OAuth flow
 * Generates state parameter, stores in session, redirects to Google
 */
router.get('/google', (req, res) => {
  try {
    // Generate random state parameter for CSRF protection
    const state = crypto.randomBytes(32).toString('hex');
    
    // Store state in session for validation in callback
    req.session.oauthState = state;
    
    // Generate authorization URL with all required parameters
    const authUrl = generateAuthUrl(state);
    
    // Redirect user to Google's OAuth consent screen
    res.redirect(authUrl);
  } catch (error) {
    console.error('OAuth initiate error:', error);
    res.status(500).json({
      error: 'Failed to initiate authentication',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * GET /auth/callback
 * Handles OAuth callback from Google
 * Validates state, exchanges code for tokens, stores in session
 */
router.get('/callback', async (req, res) => {
  try {
    const { code, state, error: oauthError } = req.query;
    
    // Handle OAuth errors from Google
    if (oauthError) {
      return res.status(400).json({
        error: 'Authentication failed',
        message: oauthError,
      });
    }
    
    // Validate state parameter to prevent CSRF attacks
    if (!state || state !== req.session.oauthState) {
      return res.status(403).json({
        error: 'Invalid state parameter',
        message: 'CSRF validation failed',
      });
    }
    
    // Clear state from session (one-time use)
    delete req.session.oauthState;
    
    // Ensure authorization code is present
    if (!code || typeof code !== 'string') {
      return res.status(400).json({
        error: 'Missing authorization code',
        message: 'No code provided in callback',
      });
    }
    
    // Exchange authorization code for tokens
    const tokens = await exchangeCodeForTokens(code);
    
    // Store tokens in session
    req.session.tokens = {
      access_token: tokens.access_token || undefined,
      refresh_token: tokens.refresh_token || undefined,
      expiry_date: tokens.expiry_date || undefined,
    };
    
    // Set credentials on OAuth client for immediate use
    setCredentials({
      access_token: tokens.access_token || undefined,
      refresh_token: tokens.refresh_token || undefined,
      expiry_date: tokens.expiry_date || undefined,
    });
    
    // Redirect to frontend dashboard
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    res.redirect(`${frontendUrl}/dashboard`);
  } catch (error) {
    console.error('OAuth callback error:', error);
    res.status(500).json({
      error: 'Authentication callback failed',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * POST /auth/logout
 * Revokes tokens and clears session
 */
router.post('/logout', async (req, res) => {
  try {
    // Revoke tokens if they exist
    if (req.session.tokens?.access_token) {
      await revokeTokens();
    }
    
    // Clear session
    req.session.destroy((err) => {
      if (err) {
        console.error('Session destruction error:', err);
        return res.status(500).json({
          error: 'Logout failed',
          message: 'Failed to clear session',
        });
      }
      
      res.json({
        success: true,
        message: 'Logged out successfully',
      });
    });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({
      error: 'Logout failed',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * GET /auth/status
 * Check authentication status
 */
router.get('/status', (req, res) => {
  const isAuthenticated = !!req.session.tokens?.access_token;
  
  res.json({
    authenticated: isAuthenticated,
    hasRefreshToken: !!req.session.tokens?.refresh_token,
    expiryDate: req.session.tokens?.expiry_date || null,
  });
});

export default router;
