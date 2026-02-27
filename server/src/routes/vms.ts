/**
 * VM Routes
 *
 * Endpoints for listing and managing GCP Compute Engine VM instances.
 */

import { Router } from 'express';
import { getOAuth2Client } from '../config/oauth.js';
import { requireAuth } from '../middleware/auth.js';
import { listVMs } from '../services/compute.js';

const router = Router();

/**
 * GET /vms
 * Lists all VM instances for the selected project
 *
 * Requires:
 * - Authentication (valid OAuth tokens)
 * - Project selection (selectedProjectId in session)
 *
 * Returns:
 * - vms: Array of VMInstance objects
 * - lastUpdated: ISO timestamp of when data was fetched
 *
 * Error responses:
 * - 400: No project selected
 * - 401: Session expired or invalid
 * - 403: Insufficient permissions to view VMs
 * - 429: Rate limited by GCP
 * - 500: Internal server error
 */
router.get('/', requireAuth, async (req, res) => {
  try {
    // Get selected project from session
    const projectId = req.session.selectedProjectId;

    if (!projectId) {
      return res.status(400).json({
        error: 'No project selected',
        message: 'Please select a GCP project first',
      });
    }

    // Get validated tokens from middleware
    const accessToken = req.validTokens?.access_token;

    if (!accessToken) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'No valid access token available',
      });
    }

    // Create OAuth2 client and set credentials
    const client = getOAuth2Client();
    client.setCredentials({ access_token: accessToken });

    // Fetch VM instances from Compute API
    const vms = await listVMs(client, projectId);

    // Return VM list with timestamp
    res.json({
      vms,
      lastUpdated: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Failed to list VMs:', error);

    // Classify GCP API errors
    if (error instanceof Error) {
      const errorMessage = error.message;

      // Check for specific GCP error codes
      if (
        errorMessage.includes('403') ||
        errorMessage.includes('permission') ||
        errorMessage.includes('forbidden')
      ) {
        return res.status(403).json({
          error: 'Permission denied',
          message:
            'Insufficient permissions to view VMs. Ensure you have compute.viewer role.',
        });
      }

      if (
        errorMessage.includes('429') ||
        errorMessage.includes('rate limit') ||
        errorMessage.includes('quota')
      ) {
        return res.status(429).json({
          error: 'Rate limited',
          message: 'Too many requests to GCP. Please try again in a moment.',
        });
      }

      if (
        errorMessage.includes('401') ||
        errorMessage.includes('unauthorized') ||
        errorMessage.includes('invalid credentials')
      ) {
        return res.status(401).json({
          error: 'Unauthorized',
          message: 'Session expired. Please log in again.',
        });
      }
    }

    // Default error response
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({
      error: 'Failed to list VMs',
      message: errorMessage,
    });
  }
});

export default router;
