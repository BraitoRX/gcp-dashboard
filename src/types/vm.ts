/**
 * Frontend VM Types
 * 
 * TypeScript interfaces for VM data from the backend API.
 * These types align with the backend Compute API response structure.
 */

/**
 * VM Instance from GCP Compute API (via backend)
 */
export interface VMInstance {
  id: string;
  name: string;
  zone: string;
  machineType: string;
  status: string;  // RUNNING, STOPPED, TERMINATED, PROVISIONING, STAGING, etc.
  creationTimestamp: string;
  externalIp: string | null;
}

/**
 * VM List Response from backend /api/vms endpoint
 */
export interface VMListResponse {
  vms: VMInstance[];
  lastUpdated: string;
}

/**
 * Return type for useVMs hook
 */
export interface UseVMsResult {
  vms: VMInstance[];
  loading: boolean;
  error: string | null;
  lastUpdated: Date | null;
  refetch: () => void;
}

/**
 * GCP VM Status values
 */
export type VMStatus = 
  | 'RUNNING'
  | 'STOPPED'
  | 'TERMINATED'
  | 'PROVISIONING'
  | 'STAGING'
  | 'STOPPING'
  | 'SUSPENDING'
  | 'SUSPENDED'
  | string;

/**
 * UI-friendly status mapping
 */
export type UIStatus = 'running' | 'stopped' | 'provisioning';

/**
 * Map GCP VM status to UI status
 */
export function mapGCPStatusToUI(status: VMStatus): UIStatus {
  const normalized = status.toUpperCase();
  
  switch (normalized) {
    case 'RUNNING':
      return 'running';
    case 'STOPPED':
    case 'TERMINATED':
      return 'stopped';
    case 'PROVISIONING':
    case 'STAGING':
    case 'STOPPING':
    case 'SUSPENDING':
      return 'provisioning';
    case 'SUSPENDED':
      return 'stopped';
    default:
      // For unknown statuses, treat as provisioning if it seems active
      return 'provisioning';
  }
}

/**
 * Extract the last segment from a GCP URL
 * e.g., "https://www.googleapis.com/compute/v1/projects/xxx/zones/us-central1-a"
 *       → "us-central1-a"
 */
export function extractLastSegment(url: string): string {
  if (!url) return '';
  const parts = url.split('/');
  return parts[parts.length - 1] || '';
}
