# Requirements: GCP Dashboard with Google Login

**Defined:** 2026-02-27
**Core Value:** Authenticated users can view and control their real GCP VM instances through an intuitive dashboard interface

## v1 Requirements

Requirements for initial release. Each maps to roadmap phases.

### Authentication

- [x] **AUTH-01**: User can authenticate via Google OAuth 2.0
- [x] **AUTH-02**: Backend securely stores OAuth tokens server-side (never in browser)
- [x] **AUTH-03**: User session persists across page refreshes
- [x] **AUTH-04**: User can select which GCP project to view
- [x] **AUTH-05**: Token refresh happens automatically when access token expires

### VM Management

- [x] **VM-01**: User can view list of all VM instances in selected project
- [x] **VM-02**: User can see VM status (RUNNING, STOPPED, TERMINATED, etc.)
- [x] **VM-03**: User can see VM name, zone, and machine type
- [x] **VM-04**: User can see VM creation timestamp
- [x] **VM-05**: User can see VM external IP address
- [x] **VM-06**: VM list auto-refreshes every 30 seconds to show current state
- [x] **VM-07**: Dashboard handles API errors gracefully (rate limits, permissions)

### Operations

- [ ] **OPS-01**: User can view recent operations log (last 10 start/stop actions)
- [ ] **OPS-02**: User can see operation status (pending, running, done, error)
- [ ] **OPS-03**: Operations show timestamps and target VM

## v2 Requirements

Deferred to future release. Tracked but not in current roadmap.

### VM Control

- **CTRL-01**: User can start VM instances
- **CTRL-02**: User can stop VM instances
- **CTRL-03**: User sees loading state during async operations
- **CTRL-04**: Operations complete notification

### Enhanced Visibility

- **ENH-01**: User can see live CPU utilization metrics
- **ENH-02**: User can see sparkline charts of recent CPU usage
- **ENH-03**: User can see disk information (size, type)
- **ENH-04**: User can filter VMs by status, zone, or name
- **ENH-05**: User can see VM labels/tags

## Out of Scope

Explicitly excluded. Documented to prevent scope creep.

| Feature | Reason |
|---------|--------|
| VM Creation Wizard | High complexity, easy to misconfigure expensive VMs. Research flagged as anti-feature. |
| Browser-based SSH | High complexity, requires IAP tunnel or proxy setup. Link to gcloud instead. |
| Multi-project Management | Adds OAuth scope complexity. Single project focus for personal tool. |
| Firewall Rule Editing | Security risk in personal tool. Use GCP Console for network changes. |
| Instance Group Management | Different mental model (autoscaling, health checks). Focus on individual VMs. |
| Real-time Console Output | High bandwidth, security concerns. Use Cloud Logging instead. |
| Custom Metric Dashboards | Out of scope — this is Cloud Monitoring territory. |
| Snapshot Management | Complex dependency chain, risk of data loss. |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| AUTH-01 | Phase 1 | Complete |
| AUTH-02 | Phase 1 | Complete |
| AUTH-03 | Phase 2 | Complete |
| AUTH-04 | Phase 2 | Complete |
| AUTH-05 | Phase 2 | Complete |
| VM-01 | Phase 3 | Complete |
| VM-02 | Phase 3 | Complete |
| VM-03 | Phase 3 | Complete |
| VM-04 | Phase 3 | Complete |
| VM-05 | Phase 3 | Complete |
| VM-06 | Phase 3 | Complete |
| VM-07 | Phase 3 | Complete |
| OPS-01 | Phase 4 | Pending |
| OPS-02 | Phase 4 | Pending |
| OPS-03 | Phase 4 | Pending |

**Coverage:**
- v1 requirements: 15 total
- Mapped to phases: 15
- Unmapped: 0 ✓

**Phase Summary:**
- **Phase 1 (Backend OAuth Foundation):** AUTH-01, AUTH-02 — OAuth flow and secure token storage
- **Phase 2 (Session & Token Management):** AUTH-03, AUTH-04, AUTH-05 — Session persistence, project selection, token refresh
- **Phase 3 (GCP Compute API Integration):** VM-01 through VM-07 — VM listing, details, auto-refresh, error handling
- **Phase 4 (Operations Logging):** OPS-01, OPS-02, OPS-03 — Recent operations log with status tracking

---
*Requirements defined: 2026-02-27*
*Last updated: 2026-02-27 after initial definition*
