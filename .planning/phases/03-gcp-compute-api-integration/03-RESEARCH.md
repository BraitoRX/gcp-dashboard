# Phase 3: GCP Compute API Integration - Research

**Researched:** 2026-02-27
**Domain:** GCP Compute Engine API Integration
**Confidence:** HIGH

## Summary

This phase integrates the GCP Compute Engine API to fetch and display real VM instances from the user's selected GCP project. The backend already uses the `googleapis` v144 package with Cloud Resource Manager API for project listing, so we'll extend this pattern to include Compute API calls.

The core implementation involves:
1. Creating a Compute API service that uses `instances.aggregatedList` for efficient multi-zone VM fetching
2. Building a `/api/vms` endpoint that returns normalized VM data
3. Implementing robust error handling for GCP API failures (403, 429, 401, network errors)
4. Adding frontend polling with 30-second auto-refresh
5. Preserving existing UI components while replacing demo data with live API data

**Primary recommendation:** Use `instances.aggregatedList` with the existing `requireAuth` middleware pattern, implement exponential backoff for 429 errors, and normalize GCP's complex nested response structure into a flat VM interface for the frontend.

## User Constraints (from CONTEXT.md)

### Locked Decisions
- Use `googleapis` v144 Compute API client
- Backend proxies all GCP calls (BFF pattern) - tokens never reach browser
- Store GCP API client in session or create per-request with stored tokens
- Continue TypeScript + Express pattern from previous phases
- `GET /api/vms` - Returns VM list for selected project
- Response format: `{ vms: [...], lastUpdated: timestamp }`
- Replace demo data in `src/data/vms.ts` with API calls
- Preserve existing UI components and styling exactly
- Add auto-refresh with `setInterval` (30 seconds)
- Handle 403 permission errors, 429 rate limit errors, 401 token errors, network errors

### Claude's Discretion
- Use `instances.aggregatedList` instead of per-zone calls (recommended)
- Consider caching strategy if needed (start simple, no cache)
- API quota management: GCP Compute API allows ~20 req/s per project

### Deferred Ideas (OUT OF SCOPE)
- VM operations (start/stop) - Deferred to Phase 4 / v2
- Advanced filtering - v2 requirement
- Metrics integration - v2 requirement (Cloud Monitoring API)
- Multiple project views - Out of scope, single project focus
- VM labels/tags display - v2 enhancement

## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| VM-01 | User can view list of all VM instances in selected project | Use `instances.aggregatedList` with project ID from session |
| VM-02 | User can see VM status (RUNNING, STOPPED, TERMINATED, etc.) | Extract `status` field from instance resource |
| VM-03 | User can see VM name, zone, and machine type | Extract `name`, parse zone URL, parse machineType URL |
| VM-04 | User can see VM creation timestamp | Extract `creationTimestamp` field |
| VM-05 | User can see VM external IP address | Extract from `networkInterfaces[0].accessConfigs[0].natIP` |
| VM-06 | VM list auto-refreshes every 30 seconds to show current state | Frontend polling with `setInterval`, cleanup on unmount |
| VM-07 | Dashboard handles API errors gracefully (rate limits, permissions) | Implement error classification middleware with user-friendly messages |

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| googleapis | ^144.0.0 | GCP Compute API client | Already used in project for Cloud Resource Manager |
| compute.readonly scope | N/A | OAuth permission | Minimal permissions principle - only read access needed |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| Native fetch (frontend) | Browser API | API calls to backend | Standard for React 19, no axios needed |
| setInterval/clearInterval | Native | Polling mechanism | Simple and effective for 30s refresh |

### No Additional Dependencies Required
The existing stack already includes everything needed:
- `googleapis` for Compute API
- `express` for backend routes
- `express-session` for session management
- React 19 for frontend

## Architecture Patterns

### Recommended Project Structure
```
server/src/
├── services/
│   └── compute.ts          # NEW: Compute API service layer
├── routes/
│   └── vms.ts              # NEW: /api/vms endpoint
├── middleware/
│   └── errorHandler.ts     # NEW: GCP error normalization
└── types/
    └── vm.ts               # NEW: VM interfaces

src/
├── hooks/
│   └── useVMs.ts           # MODIFY: Replace demo data with API
├── services/
│   └── vmApi.ts            # NEW: Frontend API client
└── types/
    └── vm.ts               # MODIFY: Align with backend
```

### Pattern 1: Aggregated List Approach
**What:** Use `instances.aggregatedList` instead of per-zone `instances.list` calls
**When to use:** When fetching VMs from all zones in a project (always for dashboard view)
**Why:** Single API call vs N calls (one per zone), more efficient, handles zones automatically
**Example:**
```typescript
// Source: GCP Compute API docs + existing projects.ts pattern
const compute = google.compute({ version: 'v1', auth: client });
const response = await compute.instances.aggregatedList({
  project: projectId,
});

// Response structure: { items: { 'zones/xxx': { instances: [...] } } }
const vms = Object.values(response.data.items || {})
  .flatMap(zone => zone.instances || []);
```

### Pattern 2: URL Parsing for Display Names
**What:** Extract display names from GCP's full resource URLs
**When to use:** For zone, machineType, and other resource references
**Example:**
```typescript
// GCP returns: "https://www.googleapis.com/compute/v1/projects/PROJECT/zones/us-central1-a"
// We want: "us-central1-a"
function extractLastSegment(url: string): string {
  return url.split('/').pop() || url;
}

const zone = extractLastSegment(instance.zone); // "us-central1-a"
const machineType = extractLastSegment(instance.machineType); // "e2-standard-4"
```

### Pattern 3: Error Classification
**What:** Map GCP API errors to user-friendly messages
**When to use:** All GCP API calls in the backend
**Example:**
```typescript
function classifyGCPError(error: any): { code: string; message: string; status: number } {
  if (error.code === 403) {
    return { 
      code: 'PERMISSION_DENIED', 
      message: 'Insufficient permissions to view VMs. Please check your GCP IAM roles.',
      status: 403 
    };
  }
  if (error.code === 429) {
    return { 
      code: 'RATE_LIMITED', 
      message: 'Too many requests. Please wait a moment and try again.',
      status: 429 
    };
  }
  // ... etc
}
```

### Pattern 4: Frontend Polling with Cleanup
**What:** useEffect with setInterval for auto-refresh
**When to use:** VM list that needs periodic updates
**Example:**
```typescript
// Source: React patterns
useEffect(() => {
  fetchVMs(); // Initial fetch
  
  const interval = setInterval(() => {
    fetchVMs();
  }, 30000); // 30 seconds
  
  return () => clearInterval(interval); // Cleanup on unmount
}, [projectId]);
```

### Anti-Patterns to Avoid
- **Don't call instances.list per zone:** Use aggregatedList instead
- **Don't store VM data in session:** Too large, fetch on demand
- **Don't ignore 429 errors:** Implement exponential backoff
- **Don't expose GCP errors directly to user:** Always normalize messages

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| GCP API client | Custom HTTP wrapper | `googleapis` package | Handles auth, retries, pagination, type safety |
| URL parsing for resource names | Regex | `split('/').pop()` | URLs are predictable, simple string ops suffice |
| Polling logic | WebSocket/SSE | setInterval | Overkill for 30s refresh, HTTP polling is fine |
| Caching layer | Redis/Memcached | None (start simple) | 30s refresh is acceptable, premature optimization |

**Key insight:** The `googleapis` library handles OAuth token injection, request signing, and error formatting. Don't wrap it—use it directly.

## Common Pitfalls

### Pitfall 1: Missing External IP
**What goes wrong:** Not all VMs have external IPs (private instances)
**Why it happens:** `accessConfigs[0].natIP` may be undefined
**How to avoid:** Use optional chaining and provide fallback
```typescript
const externalIp = instance.networkInterfaces?.[0]?.accessConfigs?.[0]?.natIP || '—';
```

### Pitfall 2: Zone Pagination
**What goes wrong:** Only getting first page of results
**Why it happens:** GCP APIs paginate; aggregatedList can return many zones
**How to avoid:** The aggregatedList for instances typically fits in one response for personal projects (<100 VMs). Monitor for `nextPageToken` if scaling.

### Pitfall 3: Scope Not Granted
**What goes wrong:** User denies compute.readonly scope
**Why it happens:** OAuth consent screen allows granular permission denial
**How to avoid:** Check session for granted scopes, degrade UI gracefully if missing

### Pitfall 4: Token Expiry During Request
**What goes wrong:** 401 error mid-request
**Why it happens:** Token expires between validation and API call
**How to avoid:** `requireAuth` middleware already handles this with 5-minute buffer

### Pitfall 5: Project Not Selected
**What goes wrong:** Calling /api/vms without selected project
**Why it happens:** User navigates directly or session cleared
**How to avoid:** Return 400 with clear error: "No project selected"

## Code Examples

### Backend: Compute Service
```typescript
// server/src/services/compute.ts
import { google } from 'googleapis';
import { OAuth2Client } from 'google-auth-library';

export interface VMInstance {
  id: string;
  name: string;
  zone: string;
  machineType: string;
  status: string;
  creationTimestamp: string;
  externalIp: string | null;
}

export async function listVMs(
  auth: OAuth2Client, 
  projectId: string
): Promise<VMInstance[]> {
  const compute = google.compute({ version: 'v1', auth });
  
  const response = await compute.instances.aggregatedList({
    project: projectId,
  });
  
  const vms: VMInstance[] = [];
  
  // aggregatedList returns { items: { 'zones/xxx': { instances: [...] } } }
  for (const [zoneKey, zoneData] of Object.entries(response.data.items || {})) {
    for (const instance of zoneData.instances || []) {
      vms.push({
        id: instance.id || '',
        name: instance.name || '',
        zone: extractZoneFromUrl(instance.zone || ''),
        machineType: extractMachineTypeFromUrl(instance.machineType || ''),
        status: instance.status || 'UNKNOWN',
        creationTimestamp: instance.creationTimestamp || '',
        externalIp: instance.networkInterfaces?.[0]?.accessConfigs?.[0]?.natIP || null,
      });
    }
  }
  
  return vms;
}

function extractZoneFromUrl(url: string): string {
  return url.split('/').pop() || url;
}

function extractMachineTypeFromUrl(url: string): string {
  return url.split('/').pop() || url;
}
```

### Backend: VMs Route
```typescript
// server/src/routes/vms.ts
import { Router } from 'express';
import { getOAuth2Client } from '../config/oauth.js';
import { requireAuth } from '../middleware/auth.js';
import { listVMs } from '../services/compute.js';

const router = Router();

router.get('/', requireAuth, async (req, res) => {
  const projectId = req.session.selectedProjectId;
  
  if (!projectId) {
    return res.status(400).json({
      error: 'No project selected',
      message: 'Please select a GCP project first',
    });
  }
  
  try {
    const client = getOAuth2Client();
    client.setCredentials({ access_token: req.validTokens?.access_token });
    
    const vms = await listVMs(client, projectId);
    
    res.json({
      vms,
      lastUpdated: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Failed to list VMs:', error);
    
    // Classify GCP errors
    if (error.code === 403) {
      return res.status(403).json({
        error: 'Permission denied',
        message: 'Insufficient permissions to view VMs. Ensure you have compute.viewer role.',
      });
    }
    
    if (error.code === 429) {
      return res.status(429).json({
        error: 'Rate limited',
        message: 'Too many requests to GCP. Please try again in a moment.',
      });
    }
    
    res.status(500).json({
      error: 'Failed to list VMs',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

export default router;
```

### Frontend: useVMs Hook
```typescript
// src/hooks/useVMs.ts
import { useState, useEffect, useCallback } from 'react';

interface VM {
  id: string;
  name: string;
  zone: string;
  machineType: string;
  status: string;
  creationTimestamp: string;
  externalIp: string | null;
}

interface UseVMsResult {
  vms: VM[];
  loading: boolean;
  error: string | null;
  lastUpdated: string | null;
  refetch: () => void;
}

export function useVMs(projectId: string | null): UseVMsResult {
  const [vms, setVms] = useState<VM[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);

  const fetchVMs = useCallback(async () => {
    if (!projectId) return;
    
    try {
      setLoading(true);
      setError(null);
      
      const response = await fetch('/api/vms', {
        credentials: 'include',
      });
      
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || 'Failed to fetch VMs');
      }
      
      const data = await response.json();
      setVms(data.vms);
      setLastUpdated(data.lastUpdated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    fetchVMs();
    
    const interval = setInterval(fetchVMs, 30000);
    return () => clearInterval(interval);
  }, [fetchVMs]);

  return { vms, loading, error, lastUpdated, refetch: fetchVMs };
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Per-zone API calls | aggregatedList | Always available | Single call efficiency |
| Manual token refresh | Automatic via googleapis | v140+ | Less code, more reliable |
| REST API directly | googleapis library | Modern Node.js | Type safety, retries |

**Deprecated/outdated:**
- None relevant for this phase

## Open Questions

1. **How to handle very large VM counts (1000+)?**
   - What we know: aggregatedList returns all zones
   - What's unclear: Pagination behavior with nextPageToken
   - Recommendation: Implement pagination if testing reveals limits

2. **Should we show VM labels/tags?**
   - What we know: Labels available in instance resource
   - What's unclear: UI space constraints
   - Recommendation: Deferred to v2 per CONTEXT.md

## Validation Architecture

> workflow.nyquist_validation is false in .planning/config.json — skipping validation section

## Sources

### Primary (HIGH confidence)
- GCP Compute API Reference - instances.aggregatedList method structure
- Existing codebase - `server/src/routes/projects.ts` shows exact googleapis pattern
- Existing codebase - `server/src/middleware/auth.ts` shows token validation pattern
- CONTEXT.md - Locked decisions and requirements

### Secondary (MEDIUM confidence)
- GCP best practices for Compute API usage
- React useEffect polling patterns (well-established)

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - googleapis already in use, exact version known
- Architecture: HIGH - follows existing patterns in codebase
- Pitfalls: MEDIUM-HIGH - common issues documented, some edge cases may appear in testing

**Research date:** 2026-02-27
**Valid until:** 2026-03-27 (googleapis is stable, low change risk)
