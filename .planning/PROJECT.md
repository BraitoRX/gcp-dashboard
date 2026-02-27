# GCP Dashboard with Google Login

## What This Is

A personal GCP Compute Engine monitoring and management dashboard. Users authenticate via Google OAuth, then view and manage their actual VM instances from GCP projects. Maintains the existing dark-themed visual design while connecting to live GCP data instead of demo data.

## Core Value

Authenticated users can view and control their real GCP VM instances through an intuitive dashboard interface.

## Requirements

### Validated

- ✓ Dark-themed dashboard UI with VM cards and metrics — existing
- ✓ Responsive layout (desktop + mobile) — existing
- ✓ Real-time metric visualization (sparklines, gauges) — existing
- ✓ VM instance status display — existing
- ✓ Navigation sidebar with route structure — existing

### Active

- [ ] User can authenticate via Google OAuth 2.0
- [ ] Backend handles OAuth flow and token management
- [ ] Backend securely stores/retrieves GCP access tokens
- [ ] Dashboard fetches real VM instances from user's GCP projects
- [ ] VM data auto-refreshes to show current state
- [ ] User can start/stop VM instances from dashboard
- [ ] User can create new VM instances via dashboard
- [ ] Error handling for GCP API failures
- [ ] Loading states while fetching GCP data

### Out of Scope

- Multi-user support — personal tool only
- Other GCP services (Storage, GKE, etc.) — Compute Engine only
- Billing/cost management — VM operations only
- Advanced IAM/permissions — uses user's own GCP credentials

## Context

**Current State:**
- React 19 + TypeScript + Tailwind CSS frontend
- Vite build system with Bun runtime
- Demo data only (no real backend)
- Simulated real-time metric updates every 5 seconds
- Static user display (admin@project-x)

**Target State:**
- Add Node.js/Express backend
- Google OAuth 2.0 integration
- GCP Compute Engine API integration
- Real-time data from live GCP projects

**Technical Constraints:**
- Must maintain existing visual design exactly
- Backend required for secure OAuth token handling
- GCP project requires OAuth 2.0 credentials setup
- User must grant compute.readonly + compute scopes

## Constraints

- **Tech Stack**: Keep React 19 + Tailwind CSS frontend. Add Express.js backend.
- **Authentication**: Google OAuth 2.0 only (no email/password)
- **Scope**: Personal use, single-user architecture
- **GCP Access**: Full Compute Engine control (start/stop/create)
- **Timeline**: Focus on core auth + VM viewing first, management ops second

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Add Express backend | OAuth tokens must be handled server-side for security | — Pending |
| Full compute scope vs readonly | User wants start/stop/create capabilities | — Pending |
| Single-user architecture | Personal tool simplifies auth model significantly | — Pending |
| Preserve existing UI exactly | User explicitly requested "same visual style" | — Pending |

---
*Last updated: 2026-02-27 after initialization*
