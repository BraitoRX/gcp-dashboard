/**
 * Projects Routes
 *
 * Endpoints for listing and managing GCP projects accessible to the user.
 */

import { Router } from 'express';
import { google } from 'googleapis';
import { getOAuth2Client } from '../config/oauth.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

/**
 * GET /projects
 * Lists all GCP projects accessible to the authenticated user
 *
 * Uses Cloud Resource Manager API v1 to fetch projects without requiring a parent organization.
 * Returns projects with the following fields:
 * - id: Project ID (e.g., "my-project-123")
 * - name: Display name (e.g., "My Project")
 * - number: Project number
 * - state: ACTIVE, DELETE_REQUESTED, etc.
 * - createTime: When the project was created
 */
router.get('/', requireAuth, async (req, res) => {
  try {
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

    // Create Cloud Resource Manager API client (v1 for listing user projects without parent)
    const cloudresourcemanager = google.cloudresourcemanager({
      version: 'v1',
      auth: client,
    });

    // Fetch projects accessible to the user
    const response = await cloudresourcemanager.projects.list({
      pageSize: 100,
    });

    // Map response to simplified format (v1 API field names)
    const projects =
      response.data.projects?.map((project) => ({
        id: project.projectId,
        name: project.name,
        number: project.projectNumber,
        state: project.lifecycleState,
        createTime: project.createTime,
      })) || [];

    // Return projects list
    res.json({
      projects,
    });
  } catch (error) {
    console.error('Failed to list projects:', error);
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({
      error: 'Failed to list projects',
      message: errorMessage,
    });
  }
});

export default router;
