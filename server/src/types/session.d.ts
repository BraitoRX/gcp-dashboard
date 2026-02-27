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
  }
}
