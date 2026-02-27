/**
 * OAuth2 Client Configuration
 * 
 * Initializes the Google OAuth2 client with credentials from environment variables.
 * Provides helper functions for authentication URL generation and token handling.
 */

import { google } from 'googleapis';
import type { OAuth2Client } from 'google-auth-library';

// OAuth2 client singleton
let oauth2Client: OAuth2Client | null = null;

/**
 * Required OAuth scopes for GCP Compute Engine access
 * - compute.readonly: Read VM instances and their status
 * - cloudplatformprojects.readonly: List accessible GCP projects
 */
export const GCP_SCOPES = [
  'https://www.googleapis.com/auth/compute.readonly',
  'https://www.googleapis.com/auth/cloudplatformprojects.readonly',
];

/**
 * Get or create the OAuth2 client instance
 * Uses singleton pattern to ensure single client across the application
 */
export function getOAuth2Client(): OAuth2Client {
  if (oauth2Client) {
    return oauth2Client;
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri = process.env.GOOGLE_REDIRECT_URI;

  if (!clientId || !clientSecret || !redirectUri) {
    throw new Error(
      'Missing OAuth credentials. Ensure GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and GOOGLE_REDIRECT_URI are set in environment.'
    );
  }

  oauth2Client = new google.auth.OAuth2(clientId, clientSecret, redirectUri);
  return oauth2Client;
}

/**
 * Generate the authorization URL for Google OAuth flow
 * Includes state parameter for CSRF protection and prompt for refresh token
 * 
 * @param state - CSRF protection state parameter
 * @returns Authorization URL to redirect user to
 */
export function generateAuthUrl(state: string): string {
  const client = getOAuth2Client();
  
  return client.generateAuthUrl({
    access_type: 'offline',        // Request refresh token
    prompt: 'consent',             // Force consent screen for refresh token
    scope: GCP_SCOPES,
    state,
    include_granted_scopes: true,  // Incremental authorization support
  });
}

/**
 * Exchange authorization code for access and refresh tokens
 * 
 * @param code - Authorization code from OAuth callback
 * @returns Token response with access_token, refresh_token, expiry_date
 */
export async function exchangeCodeForTokens(code: string) {
  const client = getOAuth2Client();
  
  try {
    const { tokens } = await client.getToken(code);
    return tokens;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    throw new Error(`Token exchange failed: ${errorMessage}`);
  }
}

/**
 * Set credentials on the OAuth2 client
 * Used when restoring session from stored tokens
 * 
 * @param tokens - Token object with access_token, refresh_token, etc.
 */
export function setCredentials(tokens: {
  access_token?: string;
  refresh_token?: string;
  expiry_date?: number;
}) {
  const client = getOAuth2Client();
  client.setCredentials(tokens);
}

/**
 * Verify if the current access token is valid or needs refresh
 * 
 * @returns true if token is valid, false if expired or missing
 */
export async function isTokenValid(): Promise<boolean> {
  const client = getOAuth2Client();
  
  if (!client.credentials.access_token) {
    return false;
  }

  try {
    // Attempt to get token info - will throw if invalid
    await client.getAccessToken();
    return true;
  } catch {
    return false;
  }
}

/**
 * Refresh the access token using the stored refresh token
 * 
 * @returns New token response with updated access_token
 */
export async function refreshAccessToken() {
  const client = getOAuth2Client();
  
  if (!client.credentials.refresh_token) {
    throw new Error('No refresh token available. User must re-authenticate.');
  }

  try {
    const { credentials } = await client.refreshAccessToken();
    client.setCredentials(credentials);
    return credentials;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    throw new Error(`Token refresh failed: ${errorMessage}`);
  }
}

/**
 * Revoke the current tokens
 * Call this on logout to invalidate tokens
 */
export async function revokeTokens() {
  const client = getOAuth2Client();
  
  if (client.credentials.access_token) {
    try {
      await client.revokeToken(client.credentials.access_token);
    } catch (error) {
      // Log but don't throw - token might already be expired
      console.warn('Token revocation failed (may already be expired):', error);
    }
  }
  
  // Clear credentials from client
  client.setCredentials({});
}

/**
 * Reset the OAuth2 client (useful for testing)
 */
export function resetOAuth2Client() {
  oauth2Client = null;
}
