# ROADMAP: GCP Dashboard with Google Login

**Project:** GCP Dashboard with Google OAuth and Compute Engine Integration  
**Core Value:** Authenticated users can view and control their real GCP VM instances through an intuitive dashboard interface  
**Depth:** Comprehensive  
**Defined:** 2026-02-27  

---

## Phases

- [~] **Phase 1: Backend OAuth Foundation** - Express server with Google OAuth 2.0 flow and secure token acquisition (3/6 plans complete)
- [ ] **Phase 2: Session & Token Management** - Persistent sessions with automatic token refresh and project selection
- [ ] **Phase 3: GCP Compute API Integration** - Fetch and display real VM instances from user's GCP projects
- [ ] **Phase 4: Operations Logging** - Track and display recent VM operations with status

---

## Requirements Summary

| Category | Count | Requirements |
|----------|-------|--------------|
| Authentication | 5 | AUTH-01, AUTH-02, AUTH-03, AUTH-04, AUTH-05 |
| VM Management | 7 | VM-01, VM-02, VM-03, VM-04, VM-05, VM-06, VM-07 |
| Operations | 3 | OPS-01, OPS-02, OPS-03 |
| **Total v1** | **15** | |

---

## Phase Details

### Phase 1: Backend OAuth Foundation

**Goal:** User can authenticate via Google OAuth and backend securely acquires and stores tokens

**Depends on:** Nothing (first phase)

**Requirements:** AUTH-01, AUTH-02

**Success Criteria** (what must be TRUE):

1. User can click "Sign in with Google" button and be redirected to Google's OAuth consent screen
2. User completes OAuth flow and is redirected back to dashboard with active session
3. Backend stores OAuth tokens server-side (never exposed to browser)
4. Authorization URL includes `access_type: 'offline'` and `prompt: 'consent'` to ensure refresh token is issued
5. State parameter validation prevents CSRF attacks during OAuth callback

**Plans:** 6/0 plans complete

1. [x] **Plan 1.1**: Create Express server scaffold with TypeScript (COMPLETE - 2026-02-27)
2. [x] **Plan 1.2**: Configure Google OAuth client with credentials (COMPLETE - 2026-02-27)
3. [x] **Plan 1.3**: Create Login Endpoint (COMPLETE - 2026-02-27)
4. [x] **Plan 1.4**: Implement OAuth Callback Handler (COMPLETE - 2026-02-27)
5. [ ] **Plan 1.5**: Create Logout Endpoint (NEXT)
6. [ ] **Plan 1.6**: Add Token Refresh Logic

**Research Notes:**
- Standard OAuth 2.0 pattern — well documented
- Critical: Must request refresh token on first auth (Google only issues once)
- Use `googleapis` v144 for OAuth2 client
- Security: Keep all credentials server-side only

---

### Phase 2: Session & Token Management

**Goal:** User session persists across page refreshes with automatic token refresh

**Depends on:** Phase 1

**Requirements:** AUTH-03, AUTH-04, AUTH-05

**Success Criteria** (what must be TRUE):

1. User remains logged in after refreshing the browser page
2. When access token expires, backend automatically uses refresh token to get new access token (user doesn't see interruption)
3. User can view list of their GCP projects and select which one to view
4. Selected project persists across page refreshes
5. Session cookie uses httpOnly, secure, and sameSite flags

**Plans:** 3 plans created

1. [ ] **Plan 02-01**: Session Persistence & Store Configuration — Install session-file-store, configure FileStore for production, ensure httpOnly/secure/sameSite cookies (AUTH-03)
2. [ ] **Plan 02-02**: Token Refresh System — Create tokenManager service, add automatic refresh middleware, handle invalid_grant errors (AUTH-05)
3. [ ] **Plan 02-03**: GCP Project Selection — Add Cloud Resource Manager scope, create /projects endpoint, add project selection with persistence (AUTH-04)

**Research Notes:**
- Use `express-session` with httpOnly cookies (never localStorage)
- Store tokens in server-side session (memory for dev, file for single-user prod)
- Handle `invalid_grant` errors gracefully (re-authentication flow)
- Test with Google Workspace accounts if possible (session control policies)

---

### Phase 3: GCP Compute API Integration

**Goal:** Dashboard displays real VM instances from user's selected GCP project with auto-refresh

**Depends on:** Phase 2

**Requirements:** VM-01, VM-02, VM-03, VM-04, VM-05, VM-06, VM-07

**Success Criteria** (what must be TRUE):

1. Dashboard shows list of all VM instances from the selected GCP project (not demo data)
2. Each VM card displays: name, zone, machine type, creation timestamp, external IP
3. Each VM shows current status (RUNNING, STOPPED, TERMINATED, etc.) with appropriate visual indicator
4. VM list automatically refreshes every 30 seconds to show current state
5. If GCP API returns error (rate limit, permission denied), dashboard shows user-friendly error message
6. Loading states display while fetching VM data from GCP
7. Use `instances.aggregatedList` for efficient multi-zone fetching (avoid per-zone API calls)

**Plans:** 3 plans (2 feature + 1 gap closure)

1. [x] **Plan 03-01**: Backend VM Service and API Endpoint — Create compute service with aggregatedList, implement /api/vms endpoint, add GCP error classification (VM-01, VM-02, VM-03, VM-04, VM-05, VM-07)
2. [x] **Plan 03-02**: Frontend VM Integration with Polling — Create frontend types and API client, implement useVMs hook with 30-second auto-refresh, integrate real data into App.tsx (VM-06, VM-07)
3. [ ] **Plan 03-03**: Fix API Endpoint Mismatch — Add /api proxy in vite.config.ts, update API_BASE_URL default to close critical gap (Gap Closure)

**Research Notes:**
- Backend proxies all GCP calls (BFF pattern) — tokens never reach browser
- Handle granular permissions: users can deny scopes, degrade UI gracefully
- Implement exponential backoff for API quota management
- GCP Compute API quotas: ~20 req/s per project

---

### Phase 4: Operations Logging

**Goal:** User can view recent VM operations with status and timestamps

**Depends on:** Phase 3

**Requirements:** OPS-01, OPS-02, OPS-03

**Success Criteria** (what must be TRUE):

1. Dashboard displays recent operations log showing last 10 VM operations
2. Each operation shows: action type (start/stop), target VM name, timestamp, current status
3. Operation status shows: pending, running, done, or error with visual indicator
4. Operations log updates when new operations are performed
5. Timestamps display in user's local timezone

**Plans:** TBD

**Research Notes:**
- Use `zoneOperations.list` or track operations via backend
- Operations are asynchronous — status polling required
- Foundation for Phase 5 (VM start/stop operations)
- Keep it simple: display-only for v1, actual operations in v2

---

## Progress Tracking

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Backend OAuth Foundation | 4/6 | Complete    | 2026-02-27 |
| 2. Session & Token Management | 0/3 | Planned     | - |
| 3. GCP Compute API Integration | 0/2 | Planned     | - |
| 4. Operations Logging | 0/2 | Not started | - |

---

## Dependencies Diagram

```
Phase 1 (OAuth Foundation)
    ↓
Phase 2 (Session Management)
    ↓
Phase 3 (GCP API Integration)
    ↓
Phase 4 (Operations Logging)
```

**Ordering Rationale:**
1. **Backend OAuth first** — All GCP API calls require authentication; cannot build VM features without it
2. **Session before data** — Tokens must be storable and refreshable before making API calls
3. **Read before enhanced features** — VM listing must work before operations logging (which depends on knowing VMs exist)

---

## Risk Areas

Based on research, these areas need special attention:

1. **Refresh Token Handling** — Google only issues refresh tokens on first authorization. Must store securely and handle missing refresh tokens.

2. **Async Operation Polling** — VM operations complete asynchronously (10-60s). Foundation for operation status tracking in Phase 4, full implementation in v2.

3. **API Quota Management** — GCP Compute API has quotas. Use `aggregatedList`, implement caching, handle rate limit errors gracefully.

4. **Session Control Policies** — Enterprise Google Workspace accounts may have forced re-authentication. Handle `invalid_rapt` errors.

---

## v2 Preview (Post-Roadmap)

Requirements planned for future release:

- **VM Control:** Start/stop VMs with async polling (CTRL-01, CTRL-02, CTRL-03, CTRL-04)
- **Enhanced Metrics:** Live CPU utilization, sparkline charts, disk info (ENH-01, ENH-02, ENH-03)
- **Filtering:** Filter VMs by status, zone, or name (ENH-04)
- **VM Labels:** Display VM labels/tags (ENH-05)

---

*Roadmap created: 2026-02-27*  
*Next step: `/gsd-plan-phase 1` to begin planning Phase 1*
