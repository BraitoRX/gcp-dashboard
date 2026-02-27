# Phase 3: GCP Compute API Integration - Context

**Gathered:** 2026-02-27
**Status:** Ready for planning
**Source:** Accumulated from Phases 1-2 completion

---

<domain>
## Phase Boundary

This phase integrates the GCP Compute Engine API to fetch and display real VM instances from the user's selected GCP project. It transforms the dashboard from a static/demo interface to a live data view.

**In scope:**
- Backend Compute API client configuration
- VM instance fetching via `instances.aggregatedList`
- API endpoint to serve VM data to frontend
- Frontend integration to display real VM data
- Auto-refresh mechanism (30-second interval)
- Error handling for API failures (rate limits, permissions)
- Loading states during data fetch

**Out of scope:**
- VM start/stop operations (Phase 4 / v2)
- Real-time metrics or monitoring (v2)
- VM creation/deletion (out of scope per requirements)

</domain>

<decisions>
## Implementation Decisions

### Backend Architecture (Locked from Phase 1-2)
- Use `googleapis` v144 Compute API client
- Backend proxies all GCP calls (BFF pattern) - tokens never reach browser
- Store GCP API client in session or create per-request with stored tokens
- Continue TypeScript + Express pattern from previous phases

### API Design (Locked)
- `GET /api/vms` - Returns VM list for selected project
- Response format: `{ vms: [...], lastUpdated: timestamp }`
- Include all VM details: name, zone, machineType, status, creationTime, networkInterfaces

### Frontend Integration (Locked)
- Replace demo data in `src/data/vms.ts` with API calls
- Preserve existing UI components and styling exactly
- Add auto-refresh with `setInterval` (30 seconds)
- Add loading states using existing UI patterns

### Error Handling (Locked)
- Handle 403 permission errors gracefully - show "Insufficient permissions" message
- Handle 429 rate limit errors - show "Too many requests, retrying..."
- Handle 401 token errors - trigger re-authentication flow
- Network errors - show "Connection lost" with retry option

### Performance (Claude's Discretion)
- Use `instances.aggregatedList` instead of per-zone calls (recommended in research)
- Consider caching strategy if needed (start simple, no cache)
- API quota management: GCP Compute API allows ~20 req/s per project

</decisions>

<specifics>
## Specific Implementation Details

### VM Data Model
From GCP Compute API `instances.aggregatedList` response, extract:
- `name`: VM instance name
- `zone`: Full zone URL (extract last segment for display)
- `machineType`: Full machine type URL (extract last segment)
- `status`: RUNNING, STOPPED, TERMINATED, etc.
- `creationTimestamp`: ISO timestamp
- `networkInterfaces[0].accessConfigs[0].natIP`: External IP

### Required OAuth Scope
Add `https://www.googleapis.com/auth/compute.readonly` to existing scopes.

### Frontend Changes
Modify `src/hooks/useVMs.ts` to:
1. Fetch from `/api/vms` instead of returning demo data
2. Add polling with 30-second interval
3. Add loading state management
4. Add error state management

### Status Display
Use existing status color mapping:
- RUNNING: green
- STOPPED: yellow  
- TERMINATED: red
- Others: gray

</specifics>

<deferred>
## Deferred Ideas

- **VM operations** (start/stop) - Deferred to Phase 4 / v2
- **Advanced filtering** - v2 requirement
- **Metrics integration** - v2 requirement (Cloud Monitoring API)
- **Multiple project views** - Out of scope, single project focus
- **VM labels/tags display** - v2 enhancement

</deferred>

---

*Phase: 03-gcp-compute-api-integration*
*Context gathered: 2026-02-27 from project state*
