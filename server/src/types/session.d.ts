/**
 * Type declarations for Express Session
 * Extends session with custom properties for OAuth flow
 */

import 'express-session';

declare module 'express-session' {
  interface SessionData {
    oauthState?: string;
    isAuthenticated?: boolean;
    tokens?: {
      access_token?: string;
      refresh_token?: string;
      expiry_date?: number;
    };
    selectedProjectId?: string;
  }
}

/**
 * Extend Express Request interface to include validated tokens
 * Populated by requireAuth middleware after token validation/refresh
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

// Make this file a module
export {};
