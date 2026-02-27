# Phase 02: Session & Token Management - Research

**Researched:** 2026-02-27  
**Domain:** Express Session Management, Google OAuth Token Refresh, GCP Resource Manager API  
**Confidence:** HIGH

## Summary

This phase implements persistent session storage with automatic token refresh and GCP project selection. The key challenge is bridging the gap between Express's default in-memory sessions (unsuitable for production) and production-ready storage that preserves OAuth tokens across server restarts.

For token refresh, the `googleapis` library provides built-in `refreshAccessToken()` that handles the OAuth 2.0 refresh flow automatically. The critical implementation detail is detecting expired tokens before making GCP API calls and transparently refreshing them without user interruption.

The GCP Cloud Resource Manager API provides `projects.list` to enumerate accessible projects, requiring the `cloudplatformprojects.readonly` scope. Project selection persistence is straightforward—store the selected project ID in the session alongside tokens.

Error handling must distinguish between retryable errors (expired access token) and fatal errors (revoked refresh token / invalid_grant) that require re-authentication.

**Primary recommendation:** Use `session-file-store` for production (simple file-based persistence), implement automatic token refresh via a middleware/wrapper that checks expiry before GCP API calls, and add project endpoints using the Cloud Resource Manager API.

## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| AUTH-03 | User session persists across page refreshes | Session store configuration (memory for dev, file for prod), httpOnly cookies |
| AUTH-04 | User can select which GCP project to view | Cloud Resource Manager API projects.list endpoint, session storage for selectedProjectId |
| AUTH-05 | Token refresh happens automatically when access token expires | google-auth-library refreshAccessToken(), expiry_date check middleware pattern |

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| express-session | ^1.18.1 | Session middleware | De facto standard for Express sessions |
| session-file-store | ^1.5.0 | File-based session store | Simple persistence for single-user without Redis/Mongo overhead |
| googleapis | ^144.0.0 | GCP API client | Already in use, includes OAuth2 refresh logic |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| @types/session-file-store | ^1.2.5 | TypeScript types | For type safety with session-file-store |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| session-file-store | connect-redis | Redis adds infrastructure complexity for single-user tool |
| session-file-store | MemoryStore | MemoryStore leaks memory and loses data on restart |
| File persistence | SQLite | SQLite is overkill for single session file |

**Installation:**
```bash
npm install session-file-store
npm install --save-dev @types/session-file-store
```

## Architecture Patterns

### Recommended Project Structure
```
server/src/
├── config/
│   ├── oauth.ts           # OAuth2 client + token refresh logic (EXTEND)
│   └── session.ts         # Session store configuration
├── middleware/
│   └── auth.ts            # Authentication middleware (NEW)
├── routes/
│   ├── auth.ts            # Auth endpoints (EXTEND with token refresh)
│   └── projects.ts        # GCP project listing (NEW)
├── services/
│   └── tokenManager.ts    # Token refresh wrapper (NEW)
└── types/
    └── session.d.ts       # Session type extensions (EXTEND)
```

### Pattern 1: Conditional Session Store by Environment
**What:** Use MemoryStore for development (simplicity), FileStore for production (persistence)
**When to use:** Single-user personal tools where Redis is overkill
**Example:**
```typescript
// Source: express-session README + session-file-store docs
import session from 'express-session';
import createFileStore from 'session-file-store';

const FileStore = createFileStore(session);

const sessionStore = process.env.NODE_ENV === 'production'
  ? new FileStore({
      path: './sessions',
      ttl: 86400, // 24 hours
      secret: process.env.SESSION_SECRET, // encrypt session files
    })
  : undefined; // uses MemoryStore by default

app.use(session({
  store: sessionStore,
  secret: process.env.SESSION_SECRET!,
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 24 * 60 * 60 * 1000,
  },
}));
```

### Pattern 2: Automatic Token Refresh Middleware
**What:** Check token expiry before each GCP API call, refresh transparently if needed
**When to use:** Every authenticated GCP API request
**Example:**
```typescript
// Source: googleapis library patterns
import { getOAuth2Client } from '../config/oauth.js';

export async function ensureValidToken(
  tokens: { access_token?: string; refresh_token?: string; expiry_date?: number }
): Promise<{ access_token: string; expiry_date: number }> {
  const client = getOAuth2Client();
  
  // Check if token is expired or expires within 5 minutes
  const now = Date.now();
  const expiryTime = tokens.expiry_date || 0;
  const isExpired = expiryTime < now + 5 * 60 * 1000;
  
  if (!isExpired && tokens.access_token) {
    return { access_token: tokens.access_token, expiry_date: tokens.expiry_date! };
  }
  
  // Token expired, refresh it
  if (!tokens.refresh_token) {
    throw new Error('No refresh token available');
  }
  
  client.setCredentials({
    access_token: tokens.access_token,
    refresh_token: tokens.refresh_token,
  });
  
  const { credentials } = await client.refreshAccessToken();
  
  return {
    access_token: credentials.access_token!,
    expiry_date: credentials.expiry_date!,
  };
}
```

### Pattern 3: GCP Project Listing Endpoint
**What:** Use Cloud Resource Manager API to list projects user has access to
**When to use:** AUTH-04 implementation
**Example:**
```typescript
// Source: Cloud Resource Manager API docs
import { google } from 'googleapis';
import { getOAuth2Client } from '../config/oauth.js';
import { ensureValidToken } from '../services/tokenManager.js';

export async function listUserProjects(
  sessionTokens: { access_token?: string; refresh_token?: string; expiry_date?: number }
) {
  // Ensure token is valid (auto-refresh if needed)
  const validToken = await ensureValidToken(sessionTokens);
  
  const client = getOAuth2Client();
  client.setCredentials({
    access_token: validToken.access_token,
    expiry_date: validToken.expiry_date,
  });
  
  const cloudresourcemanager = google.cloudresourcemanager({
    version: 'v3',
    auth: client,
  });
  
  // List all projects the user has access to
  const response = await cloudresourcemanager.projects.list({
    pageSize: 100,
  });
  
  return response.data.projects?.map(project => ({
    id: project.projectId,
    name: project.displayName,
    number: project.name?.replace('projects/', ''),
    state: project.state,
    createTime: project.createTime,
  })) || [];
}
```

### Pattern 4: Project Selection Persistence
**What:** Store selected project ID in session, return with auth status
**When to use:** AUTH-04 - project selection across page refreshes
**Example:**
```typescript
// Extend session types
declare module 'express-session' {
  interface SessionData {
    oauthState?: string;
    isAuthenticated?: boolean;
    tokens?: {
      access_token?: string;
      refresh_token?: string;
      expiry_date?: number;
    };
    selectedProjectId?: string; // NEW
  }
}

// Endpoint to select project
router.post('/select-project', (req, res) => {
  const { projectId } = req.body;
  
  if (!projectId) {
    return res.status(400).json({ error: 'Project ID required' });
  }
  
  req.session.selectedProjectId = projectId;
  
  res.json({ success: true, projectId });
});

// Include in auth status
router.get('/status', (req, res) => {
  res.json({
    authenticated: !!req.session.tokens?.access_token,
    hasRefreshToken: !!req.session.tokens?.refresh_token,
    expiryDate: req.session.tokens?.expiry_date || null,
    selectedProjectId: req.session.selectedProjectId || null,
  });
});
```

### Anti-Patterns to Avoid
- **Storing tokens in localStorage:** Tokens must never reach browser. Always use httpOnly cookies with server-side session storage.
- **Calling refreshAccessToken on every request:** Check expiry_date first to avoid unnecessary API calls.
- **Ignoring invalid_grant errors:** When refresh token is revoked, user MUST re-authenticate. Cannot silently recover.
- **Using MemoryStore in production:** Sessions lost on restart, memory leaks with many sessions.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Token refresh logic | Manual fetch to token endpoint | `client.refreshAccessToken()` from google-auth-library | Handles all OAuth 2.0 refresh edge cases, retry logic |
| Session file encryption | Custom crypto implementation | `session-file-store` with `secret` option | Implements OWASP session encryption standards |
| Session cleanup/expiration | Manual setTimeout cleanup | FileStore's built-in `reapInterval` | Handles race conditions, stale session cleanup |
| Token expiry checking | Manual timestamp math | `client.credentials.expiry_date` | Accounts for clock skew, refresh buffer time |

**Key insight:** OAuth token refresh has subtle edge cases (clock skew, retry logic, error type discrimination). The google-auth-library has been battle-tested by millions of applications.

## Common Pitfalls

### Pitfall 1: Race Condition on Token Refresh
**What goes wrong:** Two simultaneous requests both detect expired token, both try to refresh, one fails with "token already used" error.
**Why it happens:** OAuth refresh tokens can typically only be used once. Concurrent refreshes race.
**How to avoid:** Implement refresh locking or always store refreshed tokens back to session immediately and re-check session before refresh.
**Warning signs:** Intermittent "invalid_grant" errors during high-traffic periods.

### Pitfall 2: Session Store Not Saving After Token Refresh
**What goes wrong:** Token refreshed successfully but session file not updated, next request uses old expired token.
**Why it happens:** express-session only auto-saves if session was modified. Token refresh happens outside of route handler flow.
**How to avoid:** Always call `req.session.save()` after updating tokens, or ensure token update modifies `req.session.tokens` directly (which triggers auto-save).
**Warning signs:** Token appears refreshed in logs but next request still fails with expired token.

### Pitfall 3: File Store Permissions in Production
**What goes wrong:** File-based session store fails to write, sessions not persisted.
**Why it happens:** Production user (e.g., `www-data`) doesn't have write permissions to `./sessions` directory.
**How to avoid:** Ensure sessions directory exists and has proper permissions, or use absolute path outside application directory.
**Warning signs:** Works locally, sessions lost on production server restart.

### Pitfall 4: Missing Cloud Resource Manager Scope
**What goes wrong:** projects.list returns 403 or empty list despite user having GCP projects.
**Why it happens:** OAuth flow didn't request `cloudplatformprojects.readonly` scope.
**How to avoid:** Add scope to GCP_SCOPES in oauth.ts: `'https://www.googleapis.com/auth/cloudplatformprojects.readonly'`
**Warning signs:** Empty project list or 403 errors from Cloud Resource Manager API.

### Pitfall 5: Invalid_grant Error Not Handled
**What goes wrong:** User sees cryptic error when refresh token is revoked, instead of being redirected to re-authenticate.
**Why it happens:** Token refresh error handling doesn't distinguish between retryable and fatal errors.
**How to avoid:** Check error message/code for "invalid_grant" and redirect to `/auth/google` with appropriate message.
**Warning signs:** Users stuck with "Authentication failed" errors, have to manually clear cookies.

## Code Examples

### Session Store Configuration
```typescript
// server/src/config/session.ts
import session from 'express-session';
import createFileStore from 'session-file-store';

const FileStore = createFileStore(session);

export function createSessionMiddleware() {
  const isProduction = process.env.NODE_ENV === 'production';
  
  // Use file store in production for persistence, memory for dev
  const store = isProduction
    ? new FileStore({
        path: process.env.SESSION_PATH || './sessions',
        ttl: 86400, // 24 hours in seconds
        secret: process.env.SESSION_SECRET,
        reapInterval: 3600, // Clean up expired sessions every hour
      })
    : undefined;
  
  return session({
    secret: process.env.SESSION_SECRET || 'dev-secret-change-in-production',
    resave: false,
    saveUninitialized: false,
    store,
    cookie: {
      secure: isProduction,
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
    },
    name: 'gcpdash.sid', // Custom name to avoid collisions
  });
}
```

### Token Manager Service
```typescript
// server/src/services/tokenManager.ts
import { getOAuth2Client } from '../config/oauth.js';
import type { Credentials } from 'google-auth-library';

interface TokenSet {
  access_token?: string;
  refresh_token?: string;
  expiry_date?: number;
}

interface ValidatedTokens {
  access_token: string;
  refresh_token?: string;
  expiry_date: number;
}

export class TokenRefreshError extends Error {
  constructor(
    message: string,
    public readonly code: 'NO_REFRESH_TOKEN' | 'REFRESH_FAILED' | 'TOKEN_REVOKED'
  ) {
    super(message);
    this.name = 'TokenRefreshError';
  }
}

export async function ensureValidTokens(
  tokens: TokenSet
): Promise<ValidatedTokens> {
  // Check if current token is still valid (with 5-minute buffer)
  const now = Date.now();
  const expiryTime = tokens.expiry_date || 0;
  const isValid = tokens.access_token && expiryTime > now + 5 * 60 * 1000;
  
  if (isValid) {
    return {
      access_token: tokens.access_token!,
      refresh_token: tokens.refresh_token,
      expiry_date: tokens.expiry_date!,
    };
  }
  
  // Token expired or expiring soon, need refresh
  if (!tokens.refresh_token) {
    throw new TokenRefreshError(
      'Access token expired and no refresh token available',
      'NO_REFRESH_TOKEN'
    );
  }
  
  try {
    const client = getOAuth2Client();
    client.setCredentials({
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token,
    });
    
    const { credentials } = await client.refreshAccessToken();
    
    return {
      access_token: credentials.access_token!,
      refresh_token: credentials.refresh_token || tokens.refresh_token,
      expiry_date: credentials.expiry_date!,
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    
    // Check if refresh token was revoked
    if (errorMessage.includes('invalid_grant')) {
      throw new TokenRefreshError(
        'Refresh token revoked or expired. Please re-authenticate.',
        'TOKEN_REVOKED'
      );
    }
    
    throw new TokenRefreshError(
      `Token refresh failed: ${errorMessage}`,
      'REFRESH_FAILED'
    );
  }
}
```

### Authentication Middleware
```typescript
// server/src/middleware/auth.ts
import { Request, Response, NextFunction } from 'express';
import { ensureValidTokens, TokenRefreshError } from '../services/tokenManager.js';

// Extend Express Request type
declare global {
  namespace Express {
    interface Request {
      validTokens?: {
        access_token: string;
        expiry_date: number;
      };
    }
  }
}

export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  // Check if user has session tokens
  if (!req.session.tokens?.access_token) {
    res.status(401).json({
      error: 'Unauthorized',
      message: 'Please authenticate first',
    });
    return;
  }
  
  try {
    // Ensure tokens are valid (auto-refresh if needed)
    const validTokens = await ensureValidTokens(req.session.tokens);
    
    // Update session with refreshed tokens
    req.session.tokens = {
      access_token: validTokens.access_token,
      refresh_token: validTokens.refresh_token || req.session.tokens.refresh_token,
      expiry_date: validTokens.expiry_date,
    };
    
    // Attach to request for route handlers
    req.validTokens = validTokens;
    
    next();
  } catch (error) {
    if (error instanceof TokenRefreshError && error.code === 'TOKEN_REVOKED') {
      // Clear invalid session
      req.session.destroy(() => {
        res.status(401).json({
          error: 'Session expired',
          message: 'Your session has expired. Please log in again.',
          reauthenticate: true,
        });
      });
      return;
    }
    
    console.error('Auth middleware error:', error);
    res.status(500).json({
      error: 'Authentication error',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
}
```

### Projects Route
```typescript
// server/src/routes/projects.ts
import { Router } from 'express';
import { google } from 'googleapis';
import { getOAuth2Client } from '../config/oauth.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

/**
 * GET /projects
 * List all GCP projects the user has access to
 * Protected: Requires valid authentication
 */
router.get('/', requireAuth, async (req, res) => {
  try {
    const client = getOAuth2Client();
    client.setCredentials({
      access_token: req.validTokens!.access_token,
    });
    
    const cloudresourcemanager = google.cloudresourcemanager({
      version: 'v3',
      auth: client,
    });
    
    const response = await cloudresourcemanager.projects.list({
      pageSize: 100,
    });
    
    const projects = response.data.projects?.map(project => ({
      id: project.projectId,
      name: project.displayName,
      number: project.name?.replace('projects/', ''),
      state: project.state,
      createTime: project.createTime,
    })) || [];
    
    res.json({ projects });
  } catch (error) {
    console.error('Failed to list projects:', error);
    res.status(500).json({
      error: 'Failed to list projects',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

export default router;
```

### Extended Auth Routes
```typescript
// Add to server/src/routes/auth.ts

/**
 * POST /auth/select-project
 * Store selected project ID in session
 */
router.post('/select-project', (req, res) => {
  const { projectId } = req.body;
  
  if (!projectId || typeof projectId !== 'string') {
    return res.status(400).json({
      error: 'Bad request',
      message: 'projectId is required',
    });
  }
  
  req.session.selectedProjectId = projectId;
  
  res.json({
    success: true,
    projectId,
  });
});

/**
 * GET /auth/status - Extended with project info
 */
router.get('/status', (req, res) => {
  const isAuthenticated = !!req.session.tokens?.access_token;
  
  res.json({
    authenticated: isAuthenticated,
    hasRefreshToken: !!req.session.tokens?.refresh_token,
    expiryDate: req.session.tokens?.expiry_date || null,
    selectedProjectId: req.session.selectedProjectId || null,
  });
});
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| connect-mongo for sessions | File store for single-user | 2024+ | Reduces infrastructure dependencies |
| Manual token refresh scheduling | On-demand refresh before API calls | 2023+ | Simpler, handles edge cases better |
| Storing all project metadata in session | Store only projectId | 2024+ | Smaller session, dynamic project list |

**Deprecated/outdated:**
- **cookie-parser middleware:** No longer needed since express-session 1.5.0 (reads cookies directly)
- **Synchronous session stores:** May block event loop; all modern stores are async

## Open Questions

1. **Session file encryption key management**
   - What we know: session-file-store supports encryption via `secret` option
   - What's unclear: Should we rotate encryption keys? How to handle rotation?
   - Recommendation: Use SESSION_SECRET for encryption, document that changing it invalidates all sessions

2. **Google Workspace session control handling**
   - What we know: Google Workspace admins can set session control policies causing `invalid_rapt` errors
   - What's unclear: How common is this for personal tool users?
   - Recommendation: Handle invalid_rapt same as invalid_grant - redirect to re-authenticate

3. **Project list caching**
   - What we know: projects.list can be slow (multiple API calls)
   - What's unclear: How often should we refresh the project list?
   - Recommendation: Cache for 5 minutes in development, no caching initially in production

## Sources

### Primary (HIGH confidence)
- [express-session README](https://github.com/expressjs/session/blob/master/README.md) - Session configuration, cookie options, store API
- [session-file-store npm](https://www.npmjs.com/package/session-file-store) - File store configuration, encryption options
- [Google OAuth 2.0 Docs](https://developers.google.com/identity/protocols/oauth2#expiration) - Token refresh, expiration handling, error types
- [Cloud Resource Manager API Docs](https://cloud.google.com/resource-manager/docs/creating-managing-projects) - projects.list endpoint
- [google-auth-library](https://github.com/googleapis/google-auth-library-nodejs) - refreshAccessToken() usage

### Secondary (MEDIUM confidence)
- Express.js security best practices (OWASP guidelines)
- GCP OAuth scope requirements for project listing

### Tertiary (LOW confidence)
- Community patterns for token refresh race condition handling (not officially documented)

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - express-session is de facto standard, session-file-store well-established
- Architecture: HIGH - Patterns verified against official docs and library source
- Pitfalls: MEDIUM-HIGH - Based on common community issues and official troubleshooting guides

**Research date:** 2026-02-27  
**Valid until:** 2026-04-27 (express-session is stable, unlikely to change significantly)
