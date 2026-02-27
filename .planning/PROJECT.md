# GCP Dashboard with Google Login

## What This Is

A personal GCP Compute Engine monitoring dashboard. Users authenticate via Google OAuth, select a GCP project, and view their actual VM instances with real-time data from GCP Compute API. Maintains the existing visual design while connecting to live GCP data instead of demo data.

## Core Value

Authenticated users can view their real GCP VM instances through an intuitive dashboard interface.

---

## Current State (v1.0 MVP)

**Shipped:** 2026-02-27

### What's Working

- Google OAuth 2.0 authentication with secure token storage
- Persistent sessions across page refreshes (server-side FileStore)
- Automatic token refresh before expiry
- GCP project selection with radio button UI
- Real VM instance listing from GCP Compute API
- Auto-refresh every 30 seconds
- Error handling for API failures (403, 429, 401)

### Tech Stack

- **Frontend:** React 19 + TypeScript + Tailwind CSS + Vite
- **Backend:** Node.js + Express + TypeScript
- **Authentication:** Google OAuth 2.0 with express-session
- **GCP APIs:** Compute Engine (v1), Cloud Resource Manager (v1)

### Codebase Stats

- 3,867 lines of TypeScript
- 71 commits
- 61 files changed
- Timeline: Same-day delivery (Feb 27, 2026)

---

## Requirements

### Validated (v1.0)

- ✓ AUTH-01: User can authenticate via Google OAuth 2.0 — v1.0
- ✓ AUTH-02: Backend securely stores OAuth tokens server-side — v1.0
- ✓ AUTH-03: User session persists across page refreshes — v1.0
- ✓ AUTH-04: User can select which GCP project to view — v1.0
- ✓ AUTH-05: Token refresh happens automatically — v1.0
- ✓ VM-01: User can view list of all VM instances — v1.0
- ✓ VM-02: User can see VM status — v1.0
- ✓ VM-03: User can see VM name, zone, and machine type — v1.0
- ✓ VM-04: User can see VM creation timestamp — v1.0
- ✓ VM-05: User can see VM external IP address — v1.0
- ✓ VM-06: VM list auto-refreshes every 30 seconds — v1.0
- ✓ VM-07: Dashboard handles API errors gracefully — v1.0

### Active (Next Milestone)

- [ ] OPS-01: User can view recent operations log — v1.1
- [ ] OPS-02: User can see operation status — v1.1
- [ ] OPS-03: Operations show timestamps and target VM — v1.1
- [ ] CTRL-01: User can start VM instances — v1.1+
- [ ] CTRL-02: User can stop VM instances — v1.1+

### Out of Scope

- VM Creation Wizard — anti-feature (high risk)
- Browser-based SSH — use gcloud instead
- Multi-project management — single project focus
- Firewall rule editing — security risk
- Instance group management — different use case
- Real-time console output — use Cloud Logging
- Custom metric dashboards — Cloud Monitoring territory
- Snapshot management — complex dependencies

---

## Context

### Architecture

- Backend-for-Frontend (BFF) pattern — all GCP calls proxied through backend
- Tokens never reach browser (server-side session only)
- httpOnly, secure, sameSite cookies for session management
- Vite dev proxy for seamless frontend/backend integration

### Known Issues

- Placeholder metrics (CPU, memory) — real metrics need Cloud Monitoring API
- Single project view only — multi-project requires UX redesign

---

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Add Express backend | OAuth tokens must be handled server-side | Good — secure, follows best practices |
| Server-side session storage | Tokens never exposed to browser | Good — httpOnly cookies, FileStore |
| Use aggregatedList API | Efficient multi-zone fetching | Good — single API call vs N |
| Cloud Resource Manager v1 | v3 requires org parent | Good — works for personal projects |
| Project selector component | Users need to choose project | Good — clear UX, session persistence |
| Defer Operations Logging | Core auth + viewing prioritized | Acceptable — MVP scope managed |

---

*Last updated: 2026-02-27 after v1.0 milestone completion*
