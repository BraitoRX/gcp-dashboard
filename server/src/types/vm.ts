/**
 * VM Type Definitions
 *
 * TypeScript interfaces for VM data that match both GCP API response
 * and frontend display requirements.
 */

/**
 * Represents a single VM instance
 * Maps GCP Compute Engine instance data to a simplified format
 */
export interface VMInstance {
  /** VM instance ID (unique identifier) */
  id: string;

  /** VM instance name */
  name: string;

  /** Zone where the VM is running (extracted from zone URL) */
  zone: string;

  /** Machine type (extracted from machine type URL, e.g., "e2-micro") */
  machineType: string;

  /** Current VM status (RUNNING, STOPPED, TERMINATED, etc.) */
  status: string;

  /** ISO 8601 timestamp when the VM was created */
  creationTimestamp: string;

  /** External IP address if available, null otherwise */
  externalIp: string | null;
}

/**
 * Response format for VM list endpoint
 * Includes VM array and metadata for frontend caching
 */
export interface VMListResponse {
  /** Array of VM instances */
  vms: VMInstance[];

  /** ISO 8601 timestamp of when the data was fetched */
  lastUpdated: string;
}
