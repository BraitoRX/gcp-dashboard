# Phase 1: Backend OAuth Foundation

**Phase Goal:** User can authenticate via Google OAuth and backend securely acquires and stores tokens

**Requirements:** AUTH-01, AUTH-02

---

## Success Criteria

1. ✓ User can click "Sign in with Google" button and be redirected to Google's OAuth consent screen
2. ✓ User completes OAuth flow and is redirected back to dashboard with active session
3. ✓ Backend stores OAuth tokens server-side (never exposed to browser)
4. ✓ Authorization URL includes `access_type: 'offline'` and `prompt: 'consent'` to ensure refresh token is issued
5. ✓ State parameter validation prevents CSRF attacks during OAuth callback

---

## Architecture Overview

```
┌─────────────┐      ┌─────────────────┐      ┌─────────────────┐
│   React     │      │  Express Server │      │  Google OAuth   │
│  Frontend   │◄────►│   (Port 3001)   │◄────►│     Server      │
│  (Port 5173)│      │                 │      │                 │
└─────────────┘      └─────────────────┘      └─────────────────┘
                            │
                            ▼
                     ┌─────────────────┐
                     │  Server-Side    │
                     │  Session Store  │
                     │ (Memory/Dev)    │
                     └─────────────────┘
```

---

## Plans

### Plan 1.1: Initialize Backend Structure

**Goal:** Set up Express server with TypeScript alongside existing React frontend

**Tasks:**
1. Create `server/` directory structure
2. Initialize package.json with backend dependencies
3. Set up TypeScript configuration for backend
4. Create basic Express server entry point
5. Configure CORS for frontend communication

**Files to Create:**
- `server/package.json`
- `server/tsconfig.json`
- `server/src/index.ts`
- `server/.env` (from .env.example)

**Verification:**
- `cd server && npm install` succeeds
- `npm run dev` starts server on port 3001
- Health check endpoint `GET /health` returns `{ status: 'ok' }`

---

### Plan 1.2: Configure Google OAuth Client

**Goal:** Initialize googleapis OAuth2 client with credentials

**Tasks:**
1. Read client_secret.json and extract credentials
2. Configure environment variables in server/.env
3. Create OAuth2 client initialization module
4. Define OAuth scopes (compute.readonly for now)
5. Set up redirect URI configuration

**Files to Create:**
- `server/src/config/oauth.ts`
- `server/.env` (with actual credentials)

**Verification:**
- OAuth2 client initializes without errors
- Client ID and secret loaded from environment
- Redirect URIs match client_secret.json configuration

---

### Plan 1.3: Implement OAuth Initiate Endpoint

**Goal:** Create endpoint that redirects user to Google's OAuth consent screen

**Tasks:**
1. Create `/auth/google` GET endpoint
2. Generate random state parameter for CSRF protection
3. Store state in session
4. Build authorization URL with required parameters:
   - `access_type: 'offline'` (for refresh token)
   - `prompt: 'consent'` (ensure refresh token on re-auth)
   - `scope: ['https://www.googleapis.com/auth/compute.readonly']`
   - `state` (CSRF protection)
   - `include_granted_scopes: true`
5. Redirect user to Google's authorization URL

**Files to Modify:**
- `server/src/index.ts` (add route)
- `server/src/routes/auth.ts` (new)

**Verification:**
- `GET /auth/google` redirects to Google with correct parameters
- State parameter is present and stored in session
- URL includes offline access and consent prompt

---

### Plan 1.4: Implement OAuth Callback Handler

**Goal:** Handle OAuth callback, exchange code for tokens, establish session

**Tasks:**
1. Create `/auth/callback` GET endpoint
2. Validate state parameter against session (CSRF protection)
3. Exchange authorization code for access + refresh tokens
4. Store tokens in server-side session (NOT in response)
5. Clear state from session
6. Redirect to frontend with success indicator

**Error Handling:**
- Invalid state → 403 Forbidden with error message
- Code exchange failure → 400 Bad Request with details
- User denied permission → Redirect to frontend with error param

**Files to Modify:**
- `server/src/routes/auth.ts`

**Verification:**
- Valid callback exchanges code for tokens successfully
- Tokens stored in session, not sent to frontend
- Invalid state returns 403 error
- User redirected to frontend after success

---

### Plan 1.5: Add Frontend Sign-In Button

**Goal:** Add "Sign in with Google" button that initiates OAuth flow

**Tasks:**
1. Create AuthContext for authentication state
2. Add Google Sign-In button component (classic style)
3. Button redirects to `/auth/google` (backend endpoint)
4. Handle auth state (loading, authenticated, error)
5. Store minimal auth info in frontend (just logged-in status)

**Files to Create:**
- `src/contexts/AuthContext.tsx`
- `src/components/GoogleSignInButton.tsx`

**Files to Modify:**
- `src/App.tsx` (wrap with AuthProvider)
- `src/components/Header.tsx` (add sign-in button or user info)

**Verification:**
- Button visible when user is not authenticated
- Clicking button redirects to Google OAuth
- After OAuth, user sees authenticated state
- Token never appears in browser DevTools Network tab

---

### Plan 1.6: Frontend-Backend Dev Proxy

**Goal:** Configure Vite dev server to proxy API calls to backend

**Tasks:**
1. Add proxy configuration to `vite.config.ts`
2. Proxy `/auth/*` routes to backend (port 3001)
3. Configure CORS headers in backend for dev environment
4. Ensure frontend can call backend without CORS errors

**Files to Modify:**
- `vite.config.ts`
- `server/src/index.ts` (CORS configuration)

**Verification:**
- Frontend can navigate to `/auth/google` without CORS errors
- OAuth flow completes successfully through proxy
- No mixed-content or origin errors in browser console

---

## Dependencies

### Backend (server/package.json)
```json
{
  "dependencies": {
    "express": "^5.2.1",
    "googleapis": "^144.0.0",
    "express-session": "^1.18.1",
    "cors": "^2.8.5",
    "helmet": "^8.0.0",
    "dotenv": "^16.4.7"
  },
  "devDependencies": {
    "@types/express": "^5.0.1",
    "@types/express-session": "^1.18.1",
    "@types/cors": "^2.8.17",
    "@types/node": "^22.13.14",
    "typescript": "^5.9.3",
    "tsx": "^4.19.3"
  }
}
```

---

## Security Checklist

- [ ] Client secret NEVER exposed to frontend
- [ ] Tokens stored server-side only (httpOnly session)
- [ ] State parameter validated on callback
- [ ] CSRF protection on OAuth flow
- [ ] Environment variables for all secrets
- [ ] client_secret.json in .gitignore
- [ ] .env in .gitignore

---

## Testing Plan

### Manual Test: OAuth Flow
1. Start backend: `cd server && npm run dev`
2. Start frontend: `npm run dev` (in root)
3. Navigate to `http://localhost:5173`
4. Click "Sign in with Google"
5. Complete OAuth on Google
6. Verify redirect back to dashboard
7. Check session contains tokens (backend console/logs)
8. Verify no tokens in browser DevTools

### Manual Test: CSRF Protection
1. Attempt callback without state parameter → Should fail with 403
2. Attempt callback with invalid state → Should fail with 403

---

## Commit Checkpoints

1. **"feat: initialize backend structure"** — Plans 1.1, 1.2 complete
2. **"feat: implement OAuth endpoints"** — Plans 1.3, 1.4 complete
3. **"feat: add frontend sign-in button"** — Plans 1.5, 1.6 complete

---

## Blockers & Risks

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| Google OAuth app not configured | Low | High | Verify client_secret.json has redirect_uris configured |
| Refresh token not issued | Medium | High | Ensure `prompt: 'consent'` is always included |
| CORS issues in dev | Medium | Medium | Configure Vite proxy and backend CORS properly |
| Session not persisting | Low | Medium | Use memory store for dev, check cookie settings |

---

## Notes

**Critical:** The refresh token is only issued on the FIRST authorization. If testing multiple times:
1. Revoke access at https://myaccount.google.com/permissions
2. Or use `prompt: 'consent'` to force re-consent (already included)

**Session Storage:** For development, using memory store is fine. For production, use Redis or database.

**Scopes:** Starting with `compute.readonly` (view only). Will add `compute` scope in Phase 3 for start/stop operations.

---

*Phase 1 Plan created: 2026-02-27*
