/**
 * Authentication Routes
 * 
 * OAuth 2.0 flow endpoints for Google authentication
 */

import { Router } from 'express';
import crypto from 'crypto';
import { generateAuthUrl, exchangeCodeForTokens, setCredentials, revokeTokens } from '../config/oauth.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

/**
 * GET /auth/google
 * Initiates Google OAuth flow
 * Generates state parameter, stores in session, redirects to Google
 */
router.get('/google', async (req, res) => {
  try {
    // Generate random state parameter for CSRF protection
    const state = crypto.randomBytes(32).toString('hex');

    // Store state in session for validation in callback
    req.session.oauthState = state;

    // Explicitly save session before redirect (required with saveUninitialized: false)
    await new Promise<void>((resolve, reject) => {
      req.session.save((err) => {
        if (err) reject(err);
        else resolve();
      });
    });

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
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
  const { code, state, error: oauthError } = req.query;

  // Handle OAuth errors from Google (user denied permission)
  if (oauthError) {
    console.log('User denied permission or Google returned error:', oauthError);
    return res.redirect(`${frontendUrl}?error=access_denied&message=${encodeURIComponent(String(oauthError))}`);
  }

  // Validate state parameter to prevent CSRF attacks
  if (!state || state !== req.session.oauthState) {
    return res.status(403).json({
      error: 'Invalid state parameter',
      message: 'CSRF validation failed. Please try logging in again.',
    });
  }

  // Ensure authorization code is present
  if (!code || typeof code !== 'string') {
    return res.status(400).json({
      error: 'Missing authorization code',
      message: 'No authorization code received from Google.',
    });
  }

  try {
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

    // Clear state from session (one-time use)
    delete req.session.oauthState;

    // Mark session as authenticated
    req.session.isAuthenticated = true;

    console.log('OAuth callback successful, tokens stored in session');

    // Redirect to frontend with success indicator
    res.redirect(`${frontendUrl}?auth=success`);
  } catch (error) {
    console.error('Token exchange failed:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';

    // Return 400 Bad Request for code exchange failures
    return res.status(400).json({
      error: 'Token exchange failed',
      message: errorMessage,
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
    selectedProjectId: req.session.selectedProjectId || null,
  });
});

/**
 * POST /auth/refresh
 * Manually refresh access token
 *
 * This endpoint serves two purposes:
 * 1. Allows manual testing of token refresh
 * 2. Demonstrates how to use requireAuth middleware
 *
 * The requireAuth middleware automatically refreshes the token
 * if it's expired or about to expire (within 5-minute buffer).
 * Refreshed tokens are immediately saved back to the session.
 */
router.post('/refresh', requireAuth, (req, res) => {
  // If we reach here, tokens have been validated/refreshed by middleware
  // req.validTokens is guaranteed to contain valid tokens
  res.json({
    success: true,
    message: 'Token refreshed successfully',
    expiryDate: req.validTokens?.expiry_date || null,
  });
});

/**
 * POST /auth/select-project
 * Store the selected GCP project ID in session
 *
 * Does not require authentication to allow setting before full OAuth flow completes
 */
router.post('/select-project', (req, res) => {
  const { projectId } = req.body;

  // Validate projectId
  if (!projectId || typeof projectId !== 'string') {
    return res.status(400).json({
      error: 'Bad Request',
      message: 'projectId is required and must be a string',
    });
  }

  // Store in session
  req.session.selectedProjectId = projectId;

  // Save session to persist the selection
  req.session.save((err) => {
    if (err) {
      console.error('Session save error:', err);
      return res.status(500).json({
        error: 'Failed to save project selection',
        message: 'Session save failed',
      });
    }

    res.json({
      success: true,
      projectId,
    });
  });
});

/**
 * DELETE /auth/select-project
 * Clear the selected GCP project ID from session
 */
router.delete('/select-project', (req, res) => {
  // Clear the selected project from session
  delete req.session.selectedProjectId;

  // Save session to persist the change
  req.session.save((err) => {
    if (err) {
      console.error('Session save error:', err);
      return res.status(500).json({
        error: 'Failed to clear project selection',
        message: 'Session save failed',
      });
    }

    res.json({
      success: true,
    });
  });
});

export default router;
