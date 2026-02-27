# Architecture Research: GCP OAuth Dashboard

**Domain:** GCP Compute Engine dashboard with Google OAuth  
**Researched:** 2026-02-27  
**Confidence:** HIGH (verified with Google official docs and Node.js client library)

## Standard Architecture

### System Overview

For a personal GCP OAuth dashboard, the standard architecture separates concerns between the frontend (UI), backend (auth + API proxy), and external services (Google OAuth + GCP APIs).

```
┌─────────────────────────────────────────────────────────────────┐
│                        Frontend Layer                            │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐  │
│  │   React App  │  │   Auth State │  │   VM Dashboard UI    │  │
│  │   (Vite)     │  │   (Context)  │  │   (Cards/Metrics)    │  │
│  └──────┬───────┘  └──────┬───────┘  └──────────┬───────────┘  │
├───────┬───────────────────┬─────────────────────┬───────────────┤
│       │                   │                     │               │
│  ┌────┴────┐         ┌───┴────┐           ┌────┴────┐          │
│  │  Auth   │◄────────┤ HTTP   ├──────────►│ Loading │          │
│  │  Guard  │         │ Client │           │ States  │          │
│  └─────────┘         └────────┘           └─────────┘          │
├─────────────────────────────────────────────────────────────────┤
│                        Backend Layer                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐  │
│  │  Express     │  │  OAuth Flow  │  │  GCP API Proxy       │  │
│  │  Server      │  │  Handler     │  │  (Compute Engine)    │  │
│  └──────┬───────┘  └──────┬───────┘  └──────────┬───────────┘  │
├───────┬───────────────────┬─────────────────────┬───────────────┤
│       │                   │                     │               │
│  ┌────┴────┐         ┌───┴────┐           ┌────┴────┐          │
│  │ Session │◄────────┤ Token  ├──────────►│ Error   │          │
│  │ Store   │         │ Store  │           │ Handler │          │
│  └─────────┘         └────────┘           └─────────┘          │
├─────────────────────────────────────────────────────────────────┤
│                      External Services                           │
│  ┌──────────────────────┐      ┌──────────────────────────────┐ │
│  │  Google OAuth 2.0    │      │  GCP Compute Engine API      │ │
│  │  (Authorization)     │      │  (VM instances, start/stop)  │ │
│  └──────────────────────┘      └──────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
```

### Component Responsibilities

| Component | Responsibility | Typical Implementation |
|-----------|----------------|------------------------|
| **Frontend** | Render UI, handle user interactions, display VM data | React 19 + Vite, fetch API for HTTP |
| **Auth Context** | Store auth state, protect routes, trigger login/logout | React Context or Zustand |
| **Backend Server** | Handle OAuth flow, proxy GCP API requests, manage tokens | Express.js + googleapis |
| **OAuth Handler** | Generate auth URLs, exchange codes, refresh tokens | google.auth.OAuth2 |
| **Token Store** | Securely persist refresh tokens (server-side only) | Memory (dev) / Redis (prod) / File |
| **GCP Proxy** | Make authenticated Compute Engine API calls | google.compute('v1') |
| **Error Handler** | Handle GCP API failures, token expiration | Express middleware |

## Recommended Project Structure

```
├── frontend/                    # React 19 frontend (existing)
│   ├── src/
│   │   ├── components/          # UI components (existing)
│   │   ├── hooks/               # Custom React hooks
│   │   │   ├── useAuth.ts       # Authentication hook
│   │   │   └── useVMs.ts        # VM data fetching hook
│   │   ├── context/
│   │   │   └── AuthContext.tsx  # Auth state provider
│   │   ├── services/
│   │   │   └── api.ts           # Backend API client
│   │   └── types/
│   │       └── index.ts         # TypeScript interfaces
│   └── package.json
├── backend/                     # New Express backend
│   ├── src/
│   │   ├── config/
│   │   │   └── google.ts        # OAuth client config
│   │   ├── routes/
│   │   │   ├── auth.ts          # /auth/* routes
│   │   │   └── vms.ts           # /api/vms/* routes
│   │   ├── services/
│   │   │   ├── authService.ts   # OAuth flow logic
│   │   │   └── gcpService.ts    # GCP API wrapper
│   │   ├── middleware/
│   │   │   ├── auth.ts          # Token validation
│   │   │   └── errorHandler.ts  # Error handling
│   │   ├── types/
│   │   │   └── index.ts         # TypeScript types
│   │   └── index.ts             # Express server entry
│   └── package.json
├── .env.example                 # Environment variables template
└── README.md
```

### Structure Rationale

- **frontend/**: Keeps existing React structure intact; adds auth-aware hooks
- **backend/**: Clean separation between routes, services, and middleware
- **config/**: Centralized OAuth configuration for easy environment switching
- **services/**: Business logic separated from HTTP layer for testability

## Architectural Patterns

### Pattern 1: Backend-for-Frontend (BFF)

**What:** Backend proxies all GCP API calls, frontend only talks to backend  
**When to use:** When handling OAuth tokens securely is required  
**Trade-offs:** Adds latency but ensures tokens never reach the browser

**Example:**
```typescript
// Backend: /backend/src/routes/vms.ts
router.get('/api/vms', async (req, res) => {
  const auth = await authService.getClient(req.session.userId);
  const vms = await gcpService.listInstances(auth, req.query.project);
  res.json(vms);
});

// Frontend: /frontend/src/services/api.ts
const vms = await fetch('/api/vms?project=my-project').then(r => r.json());
```

### Pattern 2: Session-Based Token Storage

**What:** Store OAuth tokens server-side, use session ID in browser  
**When to use:** Personal/single-user tools where sessions are acceptable  
**Trade-offs:** Simpler than JWT, but requires sticky sessions or shared store

**Example:**
```typescript
// Backend stores tokens per session
const tokenStore = new Map<string, Credentials>();

oauth2Client.on('tokens', (tokens) => {
  tokenStore.set(sessionId, tokens);
});
```

### Pattern 3: Refresh Token Rotation

**What:** Listen for token refresh events and persist new tokens  
**When to use:** Long-lived sessions (access tokens expire in 1 hour)  
**Trade-offs:** Essential for background sync, adds storage complexity

**Example:**
```typescript
oauth2Client.on('tokens', (tokens) => {
  if (tokens.refresh_token) {
    // Store new refresh token
    db.saveRefreshToken(userId, tokens.refresh_token);
  }
});
```

## Data Flow

### OAuth Authentication Flow

```
User clicks "Sign in with Google"
           ↓
Frontend redirects to /auth/google
           ↓
Backend generates OAuth URL (state param included)
           ↓
Redirect to Google consent screen
           ↓
Google redirects to /auth/callback?code=xxx&state=yyy
           ↓
Backend exchanges code for tokens (access + refresh)
           ↓
Tokens stored server-side (session/file)
           ↓
Redirect to dashboard with session cookie
           ↓
Frontend makes authenticated API calls
```

### VM Data Flow

```
Dashboard requests VM list
           ↓
Frontend: GET /api/vms
           ↓
Backend: Validate session
           ↓
Backend: Get OAuth client with stored tokens
           ↓
Backend: Call compute.instances.aggregatedList()
           ↓
Backend: Transform GCP response
           ↓
Backend: Return JSON to frontend
           ↓
Frontend: Render VM cards with live data
```

### Key Data Flows

1. **Initial Auth Flow:** User → Frontend → Backend → Google OAuth → Backend (store tokens) → Frontend
2. **API Request Flow:** Frontend → Backend (inject auth) → GCP API → Backend → Frontend
3. **Token Refresh Flow:** GCP API (401) → Backend (auto-refresh) → GCP API (retry) → Backend → Frontend

## Scalability Considerations

Since this is a **personal single-user tool**, most scaling concerns are minimal. However:

| Scale | Architecture Adjustments |
|-------|--------------------------|
| Single user | In-memory token storage, no persistence needed between restarts |
| Single user + persistence | File-based token storage (JSON file) |
| Multi-user (future) | Redis/database for token storage, proper session management |

### Scaling Priorities

1. **First bottleneck:** GCP API quota (1000 requests/100 seconds). Mitigate with caching and request batching.
2. **Second bottleneck:** Browser concurrent request limits. Mitigate with request consolidation on backend.

## Anti-Patterns

### Anti-Pattern 1: Storing Tokens in Browser

**What people do:** Send access tokens to frontend, store in localStorage  
**Why it's wrong:** Tokens can be stolen via XSS attacks; violates OAuth security model  
**Do this instead:** Keep all tokens server-side, use session cookies for browser auth

### Anti-Pattern 2: No Token Refresh Handling

**What people do:** Assume access tokens are valid forever  
**Why it's wrong:** Access tokens expire in 1 hour; user gets 401 errors  
**Do this instead:** Use googleapis auto-refresh or handle 401s explicitly

### Anti-Pattern 3: Frontend Directly Calls GCP API

**What people do:** Initialize Google API client in browser  
**Why it's wrong:** Requires exposing client secrets; CORS complications  
**Do this instead:** Route all GCP calls through your backend

### Anti-Pattern 4: Storing Tokens Unencrypted

**What people do:** Save tokens as plain JSON files  
**Why it's wrong:** Anyone with file access can impersonate the user  
**Do this instead:** Encrypt at rest (even simple AES), use environment variables

## Integration Points

### External Services

| Service | Integration Pattern | Notes |
|---------|---------------------|-------|
| **Google OAuth 2.0** | Authorization Code flow with PKCE | Use `access_type: 'offline'` for refresh tokens |
| **GCP Compute Engine API** | googleapis Node.js client | Requires `compute.readonly` + `compute` scopes |
| **GCP Cloud Monitoring** | Optional for metrics | Additional scope: `monitoring.read` |

### Internal Boundaries

| Boundary | Communication | Notes |
|----------|---------------|-------|
| Frontend ↔ Backend | REST API (JSON) | CORS must be configured for local dev |
| Backend ↔ Google OAuth | OAuth 2.0 protocol | State parameter required for CSRF protection |
| Backend ↔ GCP API | googleapis client | Automatic retry and auth handling |

## Build Order Implications

Based on component dependencies, the suggested build order is:

1. **Backend OAuth foundation** → Required for all authenticated flows
   - Express server setup
   - OAuth client configuration
   - /auth/google and /auth/callback routes

2. **Session/token storage** → Required before API calls work
   - Implement token store (in-memory or file)
   - Token refresh handler

3. **Backend GCP proxy** → Depends on auth working
   - GCP service wrapper
   - /api/vms routes
   - Error handling middleware

4. **Frontend auth integration** → Depends on backend auth
   - Auth context/provider
   - Login/logout UI
   - Protected routes

5. **Frontend VM integration** → Depends on backend GCP proxy
   - API client
   - VM data fetching hooks
   - Replace demo data with live data

6. **VM operations** → Depends on everything else
   - Start/stop functionality
   - Create VM form

## Sources

- [Google OAuth 2.0 Web Server Applications](https://developers.google.com/identity/protocols/oauth2/web-server) — HIGH confidence
- [googleapis/google-api-nodejs-client](https://github.com/googleapis/google-api-nodejs-client) — HIGH confidence
- [GCP Compute Engine API Reference](https://cloud.google.com/compute/docs/reference/rest/v1) — HIGH confidence
- [OAuth 2.0 for Server-side Web Apps](https://developers.google.com/identity/protocols/oauth2/web-server) — HIGH confidence

---
*Architecture research for: GCP OAuth Dashboard*  
*Researched: 2026-02-27*
