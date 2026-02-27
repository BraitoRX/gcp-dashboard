/**
 * useVMs Hook
 * 
 * React hook for fetching and managing VM data with auto-refresh polling.
 * Handles loading states, errors, and automatic data refresh every 30 seconds.
 */

import { useState, useEffect, useCallback } from 'react';
import { fetchVMs, isAuthError, VMAPIError } from '../services/vmApi.js';
import type { VMInstance, UseVMsResult } from '../types/vm.js';

/**
 * Polling interval in milliseconds (30 seconds)
 */
const POLLING_INTERVAL = 30000;

/**
 * React hook for VM data with auto-refresh polling
 * 
 * @param projectId - The selected GCP project ID (null if no project selected)
 * @returns UseVMsResult with VMs, loading state, error, last updated time, and refetch function
 */
export function useVMs(projectId: string | null): UseVMsResult {
  const [vms, setVMs] = useState<VMInstance[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  /**
   * Fetch VM data from API
   */
  const fetchData = useCallback(async () => {
    // Skip fetch if no project is selected
    if (!projectId) {
      setLoading(false);
      setVMs([]);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetchVMs();
      
      setVMs(response.vms);
      setLastUpdated(new Date(response.lastUpdated));
      setError(null);
    } catch (err) {
      // Handle authentication errors specially
      if (isAuthError(err)) {
        setError('Your session has expired. Please log in again.');
        // Optionally trigger re-auth or redirect here
      } else if (err instanceof VMAPIError) {
        setError(err.message);
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('An unexpected error occurred while fetching VMs.');
      }
      
      // Keep existing VMs on error (don't clear them)
      // This provides better UX when polling fails temporarily
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  /**
   * Manual refetch function
   */
  const refetch = useCallback(() => {
    fetchData();
  }, [fetchData]);

  /**
   * Effect for initial fetch and polling setup
   */
  useEffect(() => {
    // Initial fetch
    fetchData();

    // Set up polling interval (30 seconds)
    const interval = setInterval(fetchData, POLLING_INTERVAL);

    // Cleanup: clear interval on unmount
    return () => {
      clearInterval(interval);
    };
  }, [fetchData]);

  return {
    vms,
    loading,
    error,
    lastUpdated,
    refetch,
  };
}

export default useVMs;
