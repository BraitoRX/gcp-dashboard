# Roadmap: GCP Dashboard with Google Login

**Core Value:** Authenticated users can view and control their real GCP VM instances through an intuitive dashboard interface

---

## Milestones

- ✅ **v1.0 MVP** — Phases 1-3 (shipped 2026-02-27) — [View Archive](milestones/v1.0-ROADMAP.md)
- 🚧 **v1.1 Operations** — Phases 4-5 (planned)
- 📋 **v2.0 Control** — Phases 6-8 (future)

---

## Phases

<details>
<summary>✅ v1.0 MVP (Phases 1-3) — SHIPPED 2026-02-27</summary>

### Phase 1: Backend OAuth Foundation
- [x] Express server with TypeScript
- [x] Google OAuth 2.0 flow
- [x] Secure token storage
- [x] CSRF protection

### Phase 2: Session & Token Management
- [x] Persistent sessions with FileStore
- [x] Automatic token refresh
- [x] Project selection UI

### Phase 3: GCP Compute API Integration
- [x] VM listing from real GCP projects
- [x] Auto-refresh every 30 seconds
- [x] Error handling for API failures

</details>

### 🚧 v1.1 Operations (In Progress)

**Goal:** Track and display VM operations, add start/stop controls

- [ ] **Phase 4: Operations Logging** — Display recent VM operations with status
- [ ] **Phase 5: VM Control** — Start/stop VM instances with async polling

### 📋 v2.0 Enhanced (Planned)

**Goal:** Enhanced visibility and management features

- [ ] **Phase 6: Live Metrics** — Real CPU/memory from Cloud Monitoring
- [ ] **Phase 7: Filtering & Search** — Filter VMs by status, zone, name
- [ ] **Phase 8: Enhanced UI** — VM labels, disk info, cost estimates

---

## Progress

| Phase | Milestone | Plans Complete | Status | Completed |
|-------|-----------|----------------|--------|-----------|
| 1. Backend OAuth Foundation | v1.0 | 6/6 | Complete | 2026-02-27 |
| 2. Session & Token Management | v1.0 | 3/3 | Complete | 2026-02-27 |
| 3. GCP Compute API Integration | v1.0 | 3/3 | Complete | 2026-02-27 |
| 4. Operations Logging | v1.1 | 0/TBD | Not started | — |
| 5. VM Control | v1.1 | 0/TBD | Not started | — |
| 6. Live Metrics | v2.0 | 0/TBD | Planned | — |
| 7. Filtering & Search | v2.0 | 0/TBD | Planned | — |
| 8. Enhanced UI | v2.0 | 0/TBD | Planned | — |

---

*Roadmap updated: 2026-02-27 after v1.0 milestone*
*Next: `/gsd-new-milestone` to plan v1.1*
