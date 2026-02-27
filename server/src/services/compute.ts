/**
 * Compute Service
 *
 * Handles interactions with GCP Compute Engine API.
 * Provides functions to list and manage VM instances.
 */

import { google } from 'googleapis';
import { OAuth2Client } from 'google-auth-library';
import { VMInstance } from '../types/vm.js';

/**
 * Extract the last segment from a URL
 * Used to get zone and machine type names from GCP API URLs
 *
 * @param url - Full URL (e.g., "https://www.googleapis.com/compute/v1/projects/xxx/zones/us-central1-a")
 * @returns Last segment (e.g., "us-central1-a")
 */
function extractLastSegment(url: string): string {
  if (!url) {
    return '';
  }
  const segments = url.split('/');
  return segments[segments.length - 1] || '';
}

/**
 * List all VM instances across all zones for a project
 *
 * Uses instances.aggregatedList for efficiency - single API call
 * returns all VMs across all zones instead of making per-zone calls.
 *
 * @param auth - OAuth2Client with valid credentials
 * @param projectId - GCP project ID
 * @returns Array of VMInstance objects
 * @throws Error if API call fails
 */
export async function listVMs(
  auth: OAuth2Client,
  projectId: string
): Promise<VMInstance[]> {
  // Create Compute API client
  const compute = google.compute({
    version: 'v1',
    auth,
  });

  // Fetch all instances across all zones using aggregatedList
  const response = await compute.instances.aggregatedList({
    project: projectId,
  });

  // Process response - aggregatedList returns items keyed by zone
  // Format: { 'zones/us-central1-a': { instances: [...] }, 'zones/us-central1-b': { instances: [...] } }
  const items = response.data.items || {};

  // Flatten all instances from all zones
  const instances: VMInstance[] = Object.values(items)
    .flatMap((zoneData) => zoneData.instances || [])
    .map((instance) => ({
      id: instance.id || '',
      name: instance.name || '',
      zone: extractLastSegment(instance.zone || ''),
      machineType: extractLastSegment(instance.machineType || ''),
      status: instance.status || 'UNKNOWN',
      creationTimestamp: instance.creationTimestamp || '',
      externalIp:
        instance.networkInterfaces?.[0]?.accessConfigs?.[0]?.natIP || null,
    }));

  return instances;
}

// Re-export VMInstance type for convenience
export type { VMInstance } from '../types/vm.js';
