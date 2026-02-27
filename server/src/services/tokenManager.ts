/**
 * Token Manager Service
 * 
 * Handles token validation and automatic refresh logic.
 * Provides utilities to ensure tokens are valid before making API calls,
 * with automatic refresh using refresh tokens when access tokens expire.
 */

import { getOAuth2Client } from '../config/oauth.js';

/**
 * Token set interface for potentially incomplete tokens
 */
export interface TokenSet {
  access_token?: string;
  refresh_token?: string;
  expiry_date?: number;
}

/**
 * Validated tokens with guaranteed required fields
 */
export interface ValidatedTokens {
  access_token: string;
  refresh_token?: string;
  expiry_date: number;
}

/**
 * Error codes for token refresh failures
 */
export type TokenRefreshErrorCode = 'NO_REFRESH_TOKEN' | 'REFRESH_FAILED' | 'TOKEN_REVOKED';

/**
 * Custom error class for token refresh failures
 * Includes specific error codes for different failure scenarios
 */
export class TokenRefreshError extends Error {
  public readonly code: TokenRefreshErrorCode;

  constructor(code: TokenRefreshErrorCode, message: string) {
    super(message);
    this.name = 'TokenRefreshError';
    this.code = code;

    // Fix prototype chain for instanceof checks
    Object.setPrototypeOf(this, TokenRefreshError.prototype);
  }
}

/**
 * Buffer time in milliseconds before token expiry to trigger refresh
 * Prevents using tokens that are about to expire (5 minutes)
 */
const EXPIRY_BUFFER_MS = 5 * 60 * 1000; // 5 minutes

/**
 * Ensures tokens are valid, refreshing if necessary
 * 
 * This function:
 * 1. Checks if the current access token is still valid (with 5-minute buffer)
 * 2. If valid, returns the tokens as-is
 * 3. If expired and refresh token exists, refreshes the access token
 * 4. If refresh fails with invalid_grant, throws TOKEN_REVOKED error
 * 5. Returns refreshed tokens with new expiry date
 * 
 * @param tokens - Current token set from session
 * @returns Validated tokens (guaranteed to have access_token and expiry_date)
 * @throws TokenRefreshError if refresh fails or no refresh token available
 */
export async function ensureValidTokens(tokens: TokenSet): Promise<ValidatedTokens> {
  const now = Date.now();

  // Check if token is still valid (with buffer)
  if (
    tokens.access_token &&
    tokens.expiry_date &&
    tokens.expiry_date > now + EXPIRY_BUFFER_MS
  ) {
    // Token is still valid, return as ValidatedTokens
    return {
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token,
      expiry_date: tokens.expiry_date,
    };
  }

  // Token is expired or about to expire, need to refresh
  if (!tokens.refresh_token) {
    throw new TokenRefreshError(
      'NO_REFRESH_TOKEN',
      'No refresh token available. User must re-authenticate.'
    );
  }

  const client = getOAuth2Client();

  try {
    // Set current credentials on the client
    client.setCredentials({
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token,
    });

    // Attempt to refresh the access token
    const { credentials } = await client.refreshAccessToken();

    // Validate refreshed tokens
    if (!credentials.access_token) {
      throw new TokenRefreshError(
        'REFRESH_FAILED',
        'Token refresh succeeded but no access_token returned'
      );
    }

    if (!credentials.expiry_date) {
      throw new TokenRefreshError(
        'REFRESH_FAILED',
        'Token refresh succeeded but no expiry_date returned'
      );
    }

    // Return validated tokens
    return {
      access_token: credentials.access_token,
      refresh_token: credentials.refresh_token || tokens.refresh_token,
      expiry_date: credentials.expiry_date,
    };
  } catch (error) {
    // Check if this is an invalid_grant error (token revoked)
    if (error instanceof Error) {
      const errorMessage = error.message.toLowerCase();
      if (
        errorMessage.includes('invalid_grant') ||
        errorMessage.includes('token has been expired or revoked') ||
        errorMessage.includes('token revoked')
      ) {
        throw new TokenRefreshError(
          'TOKEN_REVOKED',
          'Access has been revoked by the user. Please log in again.'
        );
      }
    }

    // Re-throw as generic refresh failure
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    throw new TokenRefreshError(
      'REFRESH_FAILED',
      `Failed to refresh access token: ${errorMessage}`
    );
  }
}

/**
 * Check if tokens are valid without refreshing
 * 
 * @param tokens - Current token set from session
 * @returns true if token is valid and not about to expire
 */
export function isTokenValid(tokens: TokenSet): boolean {
  const now = Date.now();

  return !!(
    tokens.access_token &&
    tokens.expiry_date &&
    tokens.expiry_date > now + EXPIRY_BUFFER_MS
  );
}

/**
 * Calculate time remaining until token expires
 * 
 * @param tokens - Current token set from session
 * @returns Time remaining in milliseconds, or 0 if expired
 */
export function getTimeUntilExpiry(tokens: TokenSet): number {
  if (!tokens.expiry_date) {
    return 0;
  }

  const now = Date.now();
  const timeRemaining = tokens.expiry_date - now;

  return Math.max(0, timeRemaining);
}

/**
 * Check if token needs refresh soon (within buffer window)
 * 
 * @param tokens - Current token set from session
 * @returns true if token will expire within the buffer window
 */
export function needsRefreshSoon(tokens: TokenSet): boolean {
  const now = Date.now();

  if (!tokens.access_token || !tokens.expiry_date) {
    return true;
  }

  // Check if expiry is within buffer window
  return tokens.expiry_date <= now + EXPIRY_BUFFER_MS;
}
