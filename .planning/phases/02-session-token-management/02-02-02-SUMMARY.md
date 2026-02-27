---
phase: 02-session-token-management
plan: 02-02
subsystem: auth
tags: [oauth, token-refresh, express-middleware, typescript]

# Dependency graph
requires:
  - phase: 02-session-token-management
    provides: Session storage configuration with file-based persistence
provides:
  - Token validation and automatic refresh logic
  - Authentication middleware with auto-refresh capability
  - Extended Express.Request type with validTokens property
  - Token refresh endpoint for testing
  - TokenRefreshError class with specific error codes
affects:
  - 02-session-token-management
  - 03-gcp-compute-integration

tech-stack:
  added: []
  patterns:
    - "Token manager service for OAuth token lifecycle management"
    - "Middleware pattern for authentication requirements"
    - "5-minute expiry buffer for proactive token refresh"
    - "Error codes for specific token failure scenarios"

key-files:
  created:
    - server/src/services/tokenManager.ts
    - server/src/middleware/auth.ts
  modified:
    - server/src/types/session.d.ts
    - server/src/routes/auth.ts

key-decisions:
  - "Use 5-minute buffer before token expiry to prevent API failures"
  - "Create TokenRefreshError with specific codes (NO_REFRESH_TOKEN, REFRESH_FAILED, TOKEN_REVOKED)"
  - "Save refreshed tokens to session immediately after refresh"
  - "Attach validated tokens to req.validTokens for route handlers"
  - "Destroy session on TOKEN_REVOKED to force re-authentication"

patterns-established:
  - "requireAuth middleware automatically refreshes expired tokens"
  - "Token validation with expiry buffer prevents near-expiry token usage"
  - "Type-safe token access via Express.Request extension"
  - "Graceful re-authentication flow with reauthenticate flag"

requirements-completed: [AUTH-05]

# Metrics
duration: 2min
completed: 2026-02-27T07:49:51Z
---

# Phase 2 Plan 2: Implement Token Refresh System Summary

**Automatic token refresh with 5-minute expiry buffer, TokenRefreshError handling for revoked tokens, and requireAuth middleware that provides fresh tokens to all authenticated routes**

## Performance

- **Duration:** 2 min
- **Started:** 2026-02-27T07:47:01Z
- **Completed:** 2026-02-27T07:49:51Z
- **Tasks:** 4
- **Files modified:** 4

## Accomplishments
- Created token manager service with ensureValidTokens() for automatic refresh
- Implemented TokenRefreshError class with specific error codes (NO_REFRESH_TOKEN, REFRESH_FAILED, TOKEN_REVOKED)
- Built requireAuth middleware that automatically refreshes expired tokens
- Extended Express.Request type with validTokens property for type-safe token access
- Added /auth/refresh endpoint for manual token refresh testing
- Added optionalAuth middleware for routes with optional authentication

## Task Commits

Each task was committed atomically:

1. **Task 1: Create token manager service** - `de8d247` (feat)
2. **Task 2: Create authentication middleware with auto-refresh** - `0cdc533` (feat)
3. **Task 3: Update session types to include Express.Request extension** - `6dc9b3a` (feat)
4. **Task 4: Add token refresh endpoint for testing** - `b6f40fc` (feat)

**Plan metadata:** [PENDING]

## Files Created/Modified

- `server/src/services/tokenManager.ts` - Token validation and automatic refresh service
  - Exports: ensureValidTokens(), TokenRefreshError, isTokenValid(), getTimeUntilExpiry(), needsRefreshSoon()
  - 5-minute expiry buffer prevents using near-expiry tokens
  - Handles invalid_grant errors with TOKEN_REVOKED code
  
- `server/src/middleware/auth.ts` - Authentication middleware with auto-refresh
  - Exports: requireAuth, optionalAuth
  - Automatically refreshes expired tokens before route handler
  - Saves refreshed tokens back to session immediately
  - Returns 401 with reauthenticate: true for revoked sessions
  
- `server/src/types/session.d.ts` - Extended session and Express types
  - Added Express.Request.validTokens type extension
  - Type-safe access to validated tokens in route handlers
  
- `server/src/routes/auth.ts` - Added token refresh endpoint
  - POST /auth/refresh endpoint for testing token refresh
  - Uses requireAuth middleware to demonstrate automatic refresh

## Decisions Made

1. **5-minute expiry buffer** - Check expiry_date > now + 5 minutes before using tokens. Prevents API failures from using tokens that expire mid-request.

2. **Specific error codes** - TokenRefreshError uses NO_REFRESH_TOKEN, REFRESH_FAILED, and TOKEN_REVOKED codes. Allows middleware to handle each case appropriately (re-authenticate vs server error).

3. **Immediate session save** - Refreshed tokens are saved to session immediately after refresh via req.session.save(). Ensures tokens persist even if server crashes.

4. **req.validTokens pattern** - Validated tokens attached to request object after middleware. Route handlers get type-safe access without re-validating.

5. **Session destruction on revocation** - When TOKEN_REVOKED detected, session is destroyed and 401 returned with reauthenticate flag. Forces clean re-authentication flow.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None - all tasks completed without issues.

## User Setup Required

None - no external service configuration required. Token refresh uses existing Google OAuth credentials.

## Next Phase Readiness

- Token refresh system complete and ready for GCP API integration
- requireAuth middleware provides fresh tokens to all protected routes
- Token revocation handled gracefully with re-authentication prompt
- Ready for VM list/fetch endpoints in Phase 3
- Next step: Build GCP Compute API integration with authenticated requests

---
*Phase: 02-session-token-management*
*Completed: 2026-02-27*

## Self-Check: PASSED

- [x] server/src/services/tokenManager.ts exists with ensureValidTokens
- [x] server/src/middleware/auth.ts exists with requireAuth
- [x] server/src/types/session.d.ts includes Express.Request validTokens
- [x] server/src/routes/auth.ts has /auth/refresh endpoint
- [x] TypeScript compilation succeeds (npm run build)
- [x] All 4 commits present in git log
- [x] TokenRefreshError class with error codes
- [x] 5-minute expiry buffer implemented
