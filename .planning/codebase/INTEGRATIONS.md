# External Integrations

**Analysis Date:** 2026-02-26

## APIs & External Services

**Current State:**
- **None** - Application uses only demo/mock data
- No external API calls detected
- No SDK imports for third-party services

**Intended (based on project name "gcp-dashboard"):**
- Google Cloud Platform APIs (not yet implemented)
  - Compute Engine API - VM instance management
  - Monitoring API - Metrics collection
  - Billing API - Cost tracking

## Data Storage

**Databases:**
- None - All data is hardcoded in `src/data/demoData.ts`

**File Storage:**
- Local filesystem only - No external storage services

**Caching:**
- None - No caching layer implemented

## Authentication & Identity

**Auth Provider:**
- None - No authentication system
- Mock user profile shown in sidebar ("admin@project-x")
- No login/logout functionality

## Monitoring & Observability

**Error Tracking:**
- None

**Logs:**
- None - Console-only for development

**Analytics:**
- None

## CI/CD & Deployment

**Hosting:**
- Not configured
- Vite build produces static files for any static host

**CI Pipeline:**
- None detected
- Git repository not initialized (no `.git` directory)

## Environment Configuration

**Required env vars:**
- None currently required

**Secrets location:**
- N/A - No secrets used

**Potential future env vars (for GCP integration):**
- `VITE_GCP_PROJECT_ID` - GCP project identifier
- `VITE_GCP_API_KEY` - API key for GCP services
- `VITE_GCP_CLIENT_ID` - OAuth client ID
- `VITE_GCP_CLIENT_SECRET` - OAuth client secret

## Webhooks & Callbacks

**Incoming:**
- None

**Outgoing:**
- None

## Network Configuration

**CORS:**
- Not applicable (no API calls)

**Proxy:**
- Vite dev server proxy not configured

## Security Considerations

**Current:**
- No authentication
- No data persistence
- No sensitive data in codebase

**Future GCP Integration Considerations:**
- OAuth 2.0 flow needed for GCP API access
- Token storage strategy required
- CORS configuration for GCP API calls
- API key security (should be environment-based)

## Integration Gaps

**Missing for full GCP integration:**
1. GCP API client library (`googleapis` or `@google-cloud/*` packages)
2. Authentication flow (OAuth 2.0 or service account)
3. API endpoint configuration
4. Error handling for API failures
5. Loading states for async data fetching
6. Retry logic for failed requests

## Demo Data Source

**Location:** `src/data/demoData.ts`

Contains hardcoded mock data for:
- 5 VM instances (Google Compute Engine style)
- CPU, memory, disk, network metrics
- Cost calculations
- Status information (running/stopped/provisioning)

Data structure models GCP VM instances but is entirely synthetic.

---

*Integration audit: 2026-02-26*
