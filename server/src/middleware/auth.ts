/**
 * Authentication Middleware
 * 
 * Provides middleware for protecting routes that require authentication.
 * Automatically refreshes expired tokens and handles re-authentication flows.
 */

import { Request, Response, NextFunction } from 'express';
import { ensureValidTokens, TokenRefreshError } from '../services/tokenManager.js';

/**
 * Extend Express Request interface to include validated tokens
 * This allows route handlers to access fresh tokens after authentication
 */
declare global {
  namespace Express {
    interface Request {
      /**
       * Validated tokens available after passing through requireAuth middleware
       * Guaranteed to contain valid access_token and expiry_date
       */
      validTokens?: {
        access_token: string;
        expiry_date: number;
      };
    }
  }
}

/**
 * Middleware to require authentication for a route
 * 
 * This middleware:
 * 1. Checks if user has tokens in their session
 * 2. Validates tokens and refreshes if expired (automatic)
 * 3. Attaches validated tokens to req.validTokens for route handlers
 * 4. Handles token revocation with proper error response
 * 
 * Usage:
 * ```typescript
 * app.get('/api/protected', requireAuth, (req, res) => {
 *   // req.validTokens.access_token is guaranteed to be valid
 *   const accessToken = req.validTokens!.access_token;
 *   // ... use token for API calls
 * });
 * ```
 * 
 * @param req - Express request object
 * @param res - Express response object
 * @param next - Express next function
 */
export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    // Check if user has tokens in session
    if (!req.session.tokens?.access_token) {
      res.status(401).json({
        error: 'Unauthorized',
        message: 'Please authenticate first',
      });
      return;
    }

    // Ensure tokens are valid (refresh if necessary)
    const validTokens = await ensureValidTokens(req.session.tokens);

    // Update session with refreshed tokens if they changed
    if (validTokens.access_token !== req.session.tokens.access_token) {
      req.session.tokens = {
        access_token: validTokens.access_token,
        refresh_token: validTokens.refresh_token,
        expiry_date: validTokens.expiry_date,
      };

      // Save session to persist refreshed tokens
      await new Promise<void>((resolve, reject) => {
        req.session.save((err) => {
          if (err) {
            console.error('Session save error after token refresh:', err);
            reject(err);
          } else {
            resolve();
          }
        });
      });

      console.log('Tokens refreshed and saved to session');
    }

    // Attach validated tokens to request for route handlers
    req.validTokens = {
      access_token: validTokens.access_token,
      expiry_date: validTokens.expiry_date,
    };

    // Continue to the route handler
    next();
  } catch (error) {
    // Handle specific token refresh errors
    if (error instanceof TokenRefreshError) {
      if (error.code === 'TOKEN_REVOKED') {
        // User revoked access, destroy session and prompt re-authentication
        req.session.destroy((err) => {
          if (err) {
            console.error('Session destruction error:', err);
          }
        });

        res.status(401).json({
          error: 'Session expired',
          message: 'Your session has expired. Please log in again.',
          reauthenticate: true,
        });
        return;
      }

      if (error.code === 'NO_REFRESH_TOKEN') {
        // No refresh token available, need to re-authenticate
        res.status(401).json({
          error: 'Session expired',
          message: 'Your session has expired. Please log in again.',
          reauthenticate: true,
        });
        return;
      }

      // Other refresh failures
      console.error('Token refresh error:', error);
      res.status(500).json({
        error: 'Authentication error',
        message: error.message,
      });
      return;
    }

    // Unexpected errors
    console.error('Authentication middleware error:', error);
    res.status(500).json({
      error: 'Authentication error',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
}

/**
 * Optional authentication middleware
 * 
 * Similar to requireAuth but doesn't fail if user isn't authenticated.
 * Sets req.validTokens if available, otherwise continues without error.
 * 
 * Usage:
 * ```typescript
 * app.get('/api/maybe-protected', optionalAuth, (req, res) => {
 *   if (req.validTokens) {
 *     // User is authenticated, can make authenticated requests
 *   } else {
 *     // User is not authenticated, provide public data
 *   }
 * });
 * ```
 * 
 * @param req - Express request object
 * @param res - Express response object
 * @param next - Express next function
 */
export async function optionalAuth(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    // If no tokens, continue without authentication
    if (!req.session.tokens?.access_token) {
      next();
      return;
    }

    // Try to ensure tokens are valid
    const validTokens = await ensureValidTokens(req.session.tokens);

    // Update session if tokens were refreshed
    if (validTokens.access_token !== req.session.tokens.access_token) {
      req.session.tokens = {
        access_token: validTokens.access_token,
        refresh_token: validTokens.refresh_token,
        expiry_date: validTokens.expiry_date,
      };

      await new Promise<void>((resolve, reject) => {
        req.session.save((err) => {
          if (err) {
            console.error('Session save error:', err);
            reject(err);
          } else {
            resolve();
          }
        });
      });
    }

    // Attach validated tokens
    req.validTokens = {
      access_token: validTokens.access_token,
      expiry_date: validTokens.expiry_date,
    };

    next();
  } catch (error) {
    // For optional auth, just log errors and continue without auth
    if (error instanceof TokenRefreshError) {
      console.log('Optional auth: Token refresh failed, continuing without auth:', error.message);
    } else {
      console.error('Optional auth error:', error);
    }

    // Continue without authentication
    next();
  }
}
