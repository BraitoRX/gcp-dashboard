/**
 * VM API Client
 * 
 * Frontend API client for fetching VM data from the backend.
 * Handles authentication, error classification, and response parsing.
 */

import type { VMListResponse } from '../types/vm.js';

// In dev: /api/vms → (proxy rewrite) → /vms on backend
// In prod: Uses VITE_API_URL env var
const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

/**
 * Custom error class for VM API errors with status code
 */
export class VMAPIError extends Error {
  public statusCode: number;
  public code: string;

  constructor(message: string, statusCode: number, code: string = 'UNKNOWN') {
    super(message);
    this.name = 'VMAPIError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

/**
 * Classify error by HTTP status code and return user-friendly message
 */
function classifyError(response: Response, backendMessage?: string): VMAPIError {
  const status = response.status;
  
  switch (status) {
    case 401:
      return new VMAPIError(
        'Session expired. Please log in again.',
        status,
        'UNAUTHORIZED'
      );
    
    case 403:
      return new VMAPIError(
        'Insufficient permissions to view VMs.',
        status,
        'FORBIDDEN'
      );
    
    case 429:
      return new VMAPIError(
        'Too many requests. Retrying...',
        status,
        'RATE_LIMITED'
      );
    
    case 500:
      return new VMAPIError(
        backendMessage || 'Server error. Please try again later.',
        status,
        'SERVER_ERROR'
      );
    
    case 502:
    case 503:
    case 504:
      return new VMAPIError(
        'Service temporarily unavailable. Please retry.',
        status,
        'SERVICE_UNAVAILABLE'
      );
    
    default:
      return new VMAPIError(
        backendMessage || `Request failed with status ${status}`,
        status,
        'REQUEST_FAILED'
      );
  }
}

/**
 * Fetch VM list from backend API
 * 
 * @returns Promise<VMListResponse> List of VMs and last updated timestamp
 * @throws VMAPIError on authentication or API errors
 */
export async function fetchVMs(): Promise<VMListResponse> {
  try {
    const response = await fetch(`${API_BASE_URL}/vms`, {
      method: 'GET',
      credentials: 'include', // Essential for session cookie transmission
      headers: {
        'Accept': 'application/json',
      },
    });

    if (!response.ok) {
      // Try to parse error message from backend
      let errorMessage: string | undefined;
      try {
        const errorData = await response.json();
        errorMessage = errorData.message || errorData.error;
      } catch {
        // Ignore JSON parse errors for error responses
      }
      
      throw classifyError(response, errorMessage);
    }

    const data = await response.json();
    return data as VMListResponse;
    
  } catch (error) {
    // Re-throw VMAPIError instances
    if (error instanceof VMAPIError) {
      throw error;
    }
    
    // Handle network errors (fetch throws on network failure)
    if (error instanceof TypeError && error.message.includes('fetch')) {
      throw new VMAPIError(
        'Network error. Please check your connection.',
        0,
        'NETWORK_ERROR'
      );
    }
    
    // Generic error fallback
    throw new VMAPIError(
      error instanceof Error ? error.message : 'Failed to fetch VMs',
      0,
      'UNKNOWN_ERROR'
    );
  }
}

/**
 * Check if error is an authentication error (401)
 */
export function isAuthError(error: unknown): boolean {
  return error instanceof VMAPIError && error.statusCode === 401;
}

/**
 * Check if error is a rate limit error (429)
 */
export function isRateLimitError(error: unknown): boolean {
  return error instanceof VMAPIError && error.statusCode === 429;
}
