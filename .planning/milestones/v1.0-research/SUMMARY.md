# Project Research Summary

**Project:** GCP Dashboard with Google OAuth and Compute Engine Integration
**Domain:** Cloud Infrastructure Dashboard / DevOps Tool
**Researched:** 2026-02-27
**Confidence:** HIGH

## Executive Summary

This project is a **personal GCP Compute Engine dashboard** that provides a simplified alternative to the official GCP Console. Unlike enterprise-focused cloud management tools, this dashboard targets individual developers who need quick VM lifecycle management without navigating complex wizards and overwhelming options. The architecture follows a **Backend-for-Frontend (BFF)** pattern where all Google API calls are proxied through a secure Express backend—ensuring OAuth tokens never reach the browser, which is critical for security.

Based on comprehensive research using official Google documentation, the recommended approach is to build in **six sequential phases**: first establishing a secure OAuth foundation with proper refresh token handling, then implementing session-based token storage, followed by the GCP API proxy layer. Only after the backend is fully functional should frontend auth integration and VM operations be added. This order is non-negotiable because OAuth tokens must be acquired before any GCP API calls can be made, and token storage must be secure before handling refresh flows.

The **key risks** center around OAuth security and VM operation reliability: refresh tokens are only issued on first authorization (requiring explicit `prompt: 'consent'`), VM start/stop operations are asynchronous (requiring polling), and API quotas can be exhausted quickly without proper backoff strategies. Mitigation requires implementing state parameter validation, operation status polling, and exponential backoff from day one—not as afterthoughts.

## Key Findings

### Recommended Stack

The stack is built around **Node.js 22+ LTS** with **Express 5.2.1**, which is now the default npm version with official LTS support. TypeScript 5.9 provides compile-time safety for GCP API responses. The critical dependency is the **`googleapis` v144 package**, which combines both OAuth2 client AND Compute Engine API in a single package with auto-generated TypeScript definitions. Security is handled via `express-session` with httpOnly cookies (never localStorage), `helmet` for security headers, and `cors` for development.

**Core technologies:**
- **Node.js 22+ LTS**: Runtime with native fetch, stable ESM support, and 2+ years of support remaining
- **Express 5.2.1**: Web framework with better async error handling and official LTS timeline (v4 is maintenance mode only)
- **googleapis ^144.0.0**: Official Google library combining OAuth2 + Compute Engine APIs with full TypeScript support
- **express-session ^1.18.1**: Secure server-side session storage with httpOnly cookies (tokens never exposed to browser)
- **helmet ^8.0.0**: Sets 11 security headers including CSP, HSTS for OAuth app protection

**What NOT to use:**
- passport-google-oauth20 (3 years outdated, unnecessary abstraction)
- Client-side OAuth/implicit flow (deprecated by Google, XSS vulnerable)
- localStorage for tokens (vulnerable to XSS theft)
- Express 4.x (maintenance mode, no new features)

### Expected Features

The feature landscape divides cleanly into table stakes (users expect these), differentiators (competitive advantage), and anti-features (seem good but create problems).

**Must have (table stakes):**
- **VM Instance List** — Core visibility; users expect to see all VMs and their state
- **Instance Status Display** — RUNNING, STOPPED, TERMINATED states must be visible
- **Start/Stop Operations** — Basic lifecycle management with proper async handling
- **Machine Type & Zone Info** — CPU/memory specs and zonal location are critical in GCP
- **Auto-refresh** — Poll every 30s to keep status current (data gets stale quickly)
- **Error Handling** — Handle API failures, rate limits, and permissions gracefully

**Should have (differentiators):**
- **Live CPU Metrics** — Basic utilization from Cloud Monitoring API (requires additional scope)
- **Sparkline Charts** — Visual trend of recent performance (adds "wow" factor)
- **Disk Information** — Boot disk size and type display
- **Filters/Search** — Find VMs by status, zone, or name
- **Recent Operations Log** — Show last 10 start/stop operations with timestamps

**Defer (v2+):**
- **Create VM from Template** — High complexity; redirect to GCP Console initially
- **Browser SSH** — Requires IAP tunnel or proxy; high complexity, moderate value
- **Bulk Operations** — Multi-select start/stop; adds partial failure complexity
- **Cost Estimates** — Complex pricing model; can be added later

**Anti-features (avoid):**
- VM Creation Wizard — Too many fields, easy to misconfigure
- Multi-Project Management — OAuth scope explosion, token complexity
- Real-time Console Output — High bandwidth, security concerns

### Architecture Approach

The architecture follows a **Backend-for-Frontend (BFF) pattern** where the Express backend proxies all GCP API calls. This is non-negotiable because OAuth tokens must never reach the browser (XSS risk). The frontend (React 19 + Vite) only communicates with the backend via REST API, while the backend handles OAuth flows, token storage, and GCP API authentication.

**Major components:**
1. **Express Backend** — OAuth flow handler, token storage, GCP API proxy
2. **Session/Token Store** — Server-side only (memory for dev, Redis/file for persistence)
3. **Frontend React App** — Auth context, VM dashboard UI, API client
4. **Google OAuth 2.0** — Authorization code flow with PKCE and state parameter
5. **GCP Compute Engine API** — Via googleapis client with auto-retry

**Build order (critical):**
1. Backend OAuth foundation (Express + OAuth routes)
2. Session/token storage (prevents refresh token loss)
3. GCP API proxy (Compute Engine wrapper)
4. Frontend auth integration (React Context)
5. VM data fetching (replace demo data)
6. VM operations (start/stop with async polling)

### Critical Pitfalls

Research identified 7 critical pitfalls, with the top 3 being show-stoppers if not addressed:

1. **Missing Refresh Token on Subsequent Auth** — Google only issues refresh tokens on first authorization. Must set `access_type: 'offline'` AND `prompt: 'consent'` in auth URL, store securely on first auth, and re-prompt if missing.

2. **Exposing OAuth Credentials Client-Side** — Storing `client_secret` in frontend code or git allows attackers to impersonate the app. Must keep ALL credentials server-side only, never in React bundles.

3. **Not Handling Asynchronous VM Operations** — VM start/stop return immediately but complete asynchronously (10-60s). Must poll operation status via `zoneOperations.get()`, show progress in UI, and disable buttons while pending.

4. **Failing to Handle Granular Permissions** — Users can selectively deny scopes. Must check `granted_scopes`, gracefully degrade UI, and display clear messaging when features are unavailable.

5. **Ignoring Session Control Policies** — Enterprise Google Workspace accounts have forced re-authentication (1-24h). Must handle `invalid_grant` with `error_subtype: invalid_rapt` and implement graceful re-auth flows.

6. **Exceeding API Quotas Without Handling** — GCP Compute API has quotas (e.g., 20 req/s per project). Must implement exponential backoff, cache VM data, and use `instances.aggregatedList` instead of per-zone calls.

7. **Testing Mode Token Expiration** — OAuth apps in "Testing" mode have refresh tokens that expire in 7 days. Must publish to "Production" before deployment.

## Implications for Roadmap

Based on research, suggested phase structure:

### Phase 1: Backend OAuth Foundation
**Rationale:** All other functionality depends on authentication. Must be built first to enable any GCP API calls.
**Delivers:** Express server with OAuth 2.0 endpoints (`/auth/google`, `/auth/callback`), state parameter CSRF protection, secure session middleware
**Addresses:** OAuth Login (P1 from FEATURES.md)
**Avoids:** Exposed Credentials (Pitfall #2), Missing Refresh Token (Pitfall #1 — via proper `prompt: 'consent'`)
**Research Flag:** Standard pattern — OAuth 2.0 is well-documented, but token refresh handling needs careful implementation

### Phase 2: Session & Token Management
**Rationale:** Tokens must be stored securely before making API calls. Must handle refresh token rotation to prevent session loss.
**Delivers:** Server-side token storage (memory → file → Redis), refresh token persistence, token rotation handler
**Uses:** `express-session` with httpOnly cookies from STACK.md
**Avoids:** Missing Refresh Token (Pitfall #1), Testing Mode Expiration (Pitfall #7)
**Research Flag:** Low risk — standard session patterns, but test with Google Workspace account for session control policies

### Phase 3: GCP Compute API Proxy
**Rationale:** Backend must proxy GCP calls to keep tokens server-side. Depends on Phase 2 for authentication.
**Delivers:** `/api/vms` endpoints, `instances.aggregatedList` integration, basic VM data transformation
**Implements:** Backend-for-Frontend pattern from ARCHITECTURE.md
**Addresses:** VM List, Basic VM Details, Project Selection (P1 features)
**Avoids:** API Quota exhaustion (Pitfall #6 — via aggregated list), Granular Permissions issues (Pitfall #4)
**Research Flag:** Moderate — GCP API error handling and quota management need attention

### Phase 4: Frontend Auth Integration
**Rationale:** Frontend can only be built after backend auth is functional. Provides the foundation for protected routes.
**Delivers:** AuthContext provider, login/logout UI, protected route wrapper, session validation
**Implements:** Auth Context pattern from ARCHITECTURE.md
**Avoids:** Storing tokens in browser (Anti-Pattern #1)
**Research Flag:** Low risk — standard React patterns

### Phase 5: VM Operations (Start/Stop)
**Rationale:** Lifecycle operations require async polling and proper error handling. High complexity, must be isolated.
**Delivers:** Start/stop buttons with loading states, operation polling, status updates, recent operations log
**Addresses:** Start/Stop Operations, Auto-refresh (P1 features), Recent Operations Log (P2)
**Avoids:** Async VM Operations mishandling (Pitfall #3), Operation race conditions
**Research Flag:** HIGH — async operation polling is complex and error-prone; needs dedicated research

### Phase 6: Enhanced Features (Metrics & Polish)
**Rationale:** Nice-to-have features that add value but aren't required for core functionality. Can be deferred.
**Delivers:** Cloud Monitoring integration for CPU metrics, sparkline charts, disk info display, filters
**Addresses:** Live CPU Metrics, Sparklines, Disk Info, Filters (P2 features)
**Uses:** Additional `monitoring.read` scope from STACK.md
**Research Flag:** Moderate — Cloud Monitoring API integration is separate from Compute API

### Phase Ordering Rationale

1. **Backend-first is mandatory** — OAuth tokens cannot be acquired from the frontend securely, and all GCP API calls require authentication. Building frontend first would create a UI with no data source.

2. **Auth before data** — VM list display requires valid OAuth tokens. Session storage must be implemented before any API calls to prevent token loss.

3. **Read before write** — VM listing (read-only) must work before start/stop (write operations) to provide the target for operations. Write operations also have higher stakes (billing impact).

4. **Async operations isolated** — Start/stop polling is complex enough to warrant its own phase. This prevents scope creep in the "VM display" phase.

5. **Metrics last** — Live metrics require a separate API (Cloud Monitoring) with different quotas and authentication scopes. Deferring prevents distraction from core functionality.

### Research Flags

Phases likely needing deeper research during planning:
- **Phase 5 (VM Operations):** Complex async polling patterns, operation status tracking, race condition handling
- **Phase 6 (Metrics):** Cloud Monitoring API integration, time series data alignment, metric filtering

Phases with standard patterns (skip research-phase):
- **Phase 1 (OAuth Foundation):** Well-documented OAuth 2.0 flow, standard Express patterns
- **Phase 2 (Session Management):** Established session handling, token storage patterns
- **Phase 4 (Frontend Auth):** Standard React Context patterns, common auth guard implementations

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | All recommendations verified with official Express 5 LTS announcement, googleapis documentation, and current npm versions (Feb 2025) |
| Features | HIGH | Based on official GCP Compute Engine API reference and Cloud Monitoring docs; feature priorities align with standard dashboard patterns |
| Architecture | HIGH | Verified with Google OAuth 2.0 Web Server flow documentation and google-api-nodejs-client examples; BFF pattern is industry standard for OAuth apps |
| Pitfalls | HIGH | All pitfalls documented in official Google OAuth policies, GCP API best practices, and OAuth 2.0 specifications |

**Overall confidence:** HIGH

All research is based on official Google documentation and established patterns. No areas of uncertainty identified that would block implementation.

### Gaps to Address

While confidence is high overall, the following areas need validation during implementation:

- **Google Workspace session policies:** If target users include enterprise accounts, test Phase 2 with a Workspace account that has session control policies enabled. Current research indicates this is a corner case but needs verification.

- **API quota limits for large projects:** Phase 3 assumes typical personal use (< 50 VMs). If users have 100+ VMs, the `instances.aggregatedList` approach may need pagination or caching adjustments.

- **Token storage encryption:** Phase 2 recommends file-based storage for single-user tools. If deployed to a shared server, encryption at rest should be added. This is a deployment consideration, not a development blocker.

- **OAuth app publishing:** Phase 1 will initially be in "Testing" mode (7-day refresh token expiration). Must publish to "Production" before Phase 5 to avoid user friction. This is a process step, not a technical gap.

## Sources

### Primary (HIGH confidence)
- [Express 5 LTS Announcement](https://expressjs.com/2025/03/31/v5-1-latest-release.html) — Version recommendation and LTS timeline
- [Google OAuth 2.0 Web Server Applications](https://developers.google.com/identity/protocols/oauth2/web-server) — OAuth flow, token handling, security requirements
- [googleapis/google-api-nodejs-client](https://github.com/googleapis/google-api-nodejs-client) — API client usage, TypeScript definitions
- [GCP Compute Engine API Reference](https://cloud.google.com/compute/docs/reference/rest/v1) — Instance operations, async polling, quotas
- [GCP Cloud Monitoring Documentation](https://cloud.google.com/monitoring/docs) — Metrics API, time series queries
- [Google OAuth 2.0 Policies](https://developers.google.com/identity/protocols/oauth2/policies) — Security requirements, token expiration

### Secondary (MEDIUM confidence)
- [Express Security Best Practices](https://expressjs.com/en/advanced/best-practice-security.html) — Helmet, CORS, session configuration
- [CORS Middleware Documentation](https://www.npmjs.com/package/cors) — Development configuration
- [dotenv Documentation](https://www.npmjs.com/package/dotenv) — Environment variable handling

### Tertiary (LOW confidence)
- None identified — all findings backed by official documentation

---
*Research completed: 2026-02-27*
*Ready for roadmap: yes*
