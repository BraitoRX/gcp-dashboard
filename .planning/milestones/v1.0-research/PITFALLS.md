# GCP OAuth Integration Pitfalls

**Domain:** GCP OAuth Dashboard with Compute Engine Integration  
**Researched:** 2026-02-27  
**Confidence:** HIGH (based on official Google documentation)

## Critical Pitfalls

### Pitfall 1: Missing Refresh Token on Subsequent Auth Attempts

**What goes wrong:**
The `refresh_token` is only returned on the **first** authorization. Subsequent auth flows return only `access_token`, leaving the app unable to refresh credentials after the user leaves.

**Why it happens:**
Google OAuth only issues a refresh token on the initial consent. If the user has already authorized the app, re-authorizing won't include a refresh token unless `prompt: 'consent'` is explicitly set.

**Consequences:**
- App works initially but fails to refresh tokens after access token expires (typically 1 hour)
- Users must re-authenticate repeatedly
- Background operations (VM monitoring) fail when user isn't present

**Prevention:**
- Always set `access_type: 'offline'` AND `prompt: 'consent'` when generating auth URL
- Store refresh token securely on first successful auth
- Check for refresh token presence and re-prompt with consent if missing

**Warning signs:**
- Auth response missing `refresh_token` field
- Token refresh attempts return `invalid_grant` errors
- User has to log in every hour

**Phase to address:** Phase 2 (OAuth Implementation)

---

### Pitfall 2: Exposing OAuth Credentials in Client-Side Code

**What goes wrong:**
Storing `client_secret` in frontend code, environment variables checked into git, or publicly accessible locations allows attackers to impersonate the application.

**Why it happens:**
Developers mistakenly treat OAuth like API keys, not understanding that client_secret must remain server-side only.

**Consequences:**
- Attackers can use stolen credentials to phish users
- App can be blocked by Google for security violations
- User data exposure through unauthorized OAuth flows

**Prevention:**
- Keep `client_secret.json` exclusively on backend server
- Never expose client_secret to frontend (React/Vue/Angular)
- Add `client_secret.json` to `.gitignore` immediately
- Store in secure backend environment variables only

**Warning signs:**
- Client secret appears in frontend bundle
- Credentials committed to version control
- Error logs containing client_secret values

**Phase to address:** Phase 2 (OAuth Implementation)

---

### Pitfall 3: Failing to Handle Granular Permissions

**What goes wrong:**
Assuming users grant all requested scopes. Google allows users to selectively deny specific permissions (e.g., grant VM viewing but deny VM creation).

**Why it happens:**
Developers test with accounts that auto-grant all permissions, missing that production users see granular consent screens.

**Consequences:**
- App crashes when calling APIs with denied scopes
- "Forbidden" errors that seem like bugs
- Poor UX with features that don't work without explanation

**Prevention:**
- Check `granted_scopes` in auth response against requested scopes
- Gracefully degrade UI when permissions are denied
- Display clear messaging about why features are unavailable
- Implement incremental authorization (request scopes when needed)

**Warning signs:**
- `insufficient_permissions` errors in API calls
- Features work in testing but fail for real users
- User reports "buttons don't work"

**Phase to address:** Phase 2 (OAuth Implementation)

---

### Pitfall 4: Ignoring Session Control Policies (GCP Organizations)

**What goes wrong:**
Enterprise users with Google Workspace session control policies have forced re-authentication (as frequent as every hour), causing `invalid_grant` errors that look like token expiration.

**Why it happens:**
GCP organization admins can set session lengths (1-24 hours). When sessions expire, refresh tokens become invalid with error_subtype: `invalid_rapt`.

**Consequences:**
- App works for personal accounts but fails for enterprise users
- "Random" authentication failures that are hard to reproduce
- Support tickets from users who can't maintain sessions

**Prevention:**
- Handle `invalid_grant` with error_subtype checking
- Implement graceful re-authentication flows
- Don't assume refresh tokens last indefinitely
- Test with Google Workspace accounts if possible

**Warning signs:**
- `invalid_grant` errors with `error_subtype: invalid_rapt`
- Tokens work for 1 hour then fail (matches session control duration)
- Issues only affect users with @company.com emails

**Phase to address:** Phase 3 (VM Integration)

---

### Pitfall 5: Not Handling Asynchronous VM Operations

**What goes wrong:**
Treating VM start/stop operations as synchronous. GCP Compute Engine operations return immediately but complete asynchronously, leading to premature "operation completed" messaging.

**Why it happens:**
REST APIs often complete actions immediately, but GCP operations (start, stop, create, delete) return operation IDs that must be polled for completion.

**Consequences:**
- UI shows "VM started" but VM is still in PROVISIONING state
- Users attempt actions on VMs that aren't ready
- Race conditions when multiple operations queued
- Billing surprises from partial operations

**Prevention:**
- Always poll operation status via `zoneOperations.get()` or `globalOperations.get()`
- Implement operation tracking in backend
- Show real-time operation progress in UI
- Disable action buttons while operations pending

**Warning signs:**
- API returns 200 but VM status hasn't changed
- "Operation completed" followed by VM in wrong state
- Users report "nothing happens" when starting VMs

**Phase to address:** Phase 4 (VM Management)

---

### Pitfall 6: Exceeding API Quotas Without Handling

**What goes wrong:**
Hitting GCP Compute Engine API rate limits (e.g., 20 requests/second per project) without proper handling, causing cascading failures.

**Why it happens:**
Dashboards polling VM status every few seconds with multiple projects can quickly exhaust quotas.

**Consequences:**
- API requests return 429 (Too Many Requests)
- Dashboard appears "frozen" or non-responsive
- Background sync operations fail silently

**Prevention:**
- Implement exponential backoff for API retries
- Cache VM data and use intelligent polling intervals
- Monitor quota usage via API
- Use aggregated list operations (`instances.aggregatedList`) instead of per-zone calls

**Warning signs:**
- 429 HTTP status codes in logs
- Increasing response times from API
- Dashboard slow to update after working initially

**Phase to address:** Phase 3 (VM Integration)

---

### Pitfall 7: Testing Mode Token Expiration

**What goes wrong:**
OAuth app in "Testing" mode issues refresh tokens that expire in 7 days, causing mysterious auth failures after a week.

**Why it happens:**
Google limits refresh token lifetime for unverified/testing apps to 7 days for security.

**Consequences:**
- App works perfectly during development/testing
- Suddenly requires re-authentication after 7 days
- Users confused why they need to log in again

**Prevention:**
- Publish app to "Production" status before final deployment
- Implement token expiration detection and graceful re-auth
- Document this limitation for beta users

**Warning signs:**
- Refresh tokens work for exactly 7 days then fail
- `invalid_grant` errors on token refresh after one week
- Console shows app in "Testing" status

**Phase to address:** Phase 2 (OAuth Implementation)

---

## Technical Debt Patterns

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|----------|-------------------|----------------|-----------------|
| Store tokens in localStorage | Simple implementation | XSS vulnerabilities, token theft | Never for refresh tokens; access tokens only with short expiry |
| Skip state parameter validation | Faster dev iteration | CSRF vulnerabilities, security breaches | Never in production |
| Poll VM status every 5 seconds | Real-time appearance | API quota exhaustion, rate limiting | Only with < 10 VMs and backoff strategy |
| Hardcode project IDs | Quick testing | No multi-project support, deployment headaches | Only for initial prototype, refactor by Phase 3 |
| Ignore operation status polling | Simpler code | Race conditions, false success messages | Never for mutating operations |

## Integration Gotchas

| Integration | Common Mistake | Correct Approach |
|-------------|----------------|------------------|
| Google OAuth | Storing client_secret in frontend | Keep ALL credentials server-side only |
| GCP Compute API | Using synchronous patterns | Treat all VM operations as async, poll operation status |
| Token refresh | Assuming refresh tokens last forever | Handle revocation, expiration, and session policies gracefully |
| Scope requests | Requesting all scopes upfront | Use incremental authorization, request when needed |
| Project listing | Assuming user has access to all projects | Handle `403` on project listing, show accessible projects only |

## Security Mistakes

| Mistake | Risk | Prevention |
|---------|------|------------|
| Including client_secret in repo | Credential theft, unauthorized app usage | Add to .gitignore, use environment variables |
| Passing tokens in URL params | Tokens logged in server logs, browser history | Use Authorization header only |
| No state parameter validation | CSRF attacks allowing unauthorized access | Always validate state matches session |
| Storing refresh tokens unencrypted | Token theft leading to prolonged unauthorized access | Encrypt at rest, use secure storage |
| Ignoring HTTPS in development | Man-in-the-middle attacks | Use HTTPS even in local development |
| No token expiration checks | Using expired tokens causes API failures | Check expiry before API calls, refresh proactively |

## UX Pitfalls

| Pitfall | User Impact | Better Approach |
|---------|-------------|-----------------|
| Generic "Authentication failed" messages | Users don't know how to fix | Show specific errors: "Please grant VM management permission" |
| No loading states during auth | Users think app is broken | Show clear "Connecting to Google..." indicators |
| Blocking UI during token refresh | App appears frozen | Refresh tokens in background, queue API calls |
| Not explaining why permissions needed | Users deny scopes | Contextual explanations: "We need this to start/stop your VMs" |
| Showing all GCP projects | Information overload, security concern | Filter to projects with Compute Engine enabled |

## "Looks Done But Isn't" Checklist

- [ ] **OAuth Flow:** Often missing refresh token storage — verify tokens persist across sessions
- [ ] **Token Refresh:** Often missing error handling for revoked tokens — test with manual revocation
- [ ] **VM Operations:** Often missing async operation polling — verify status updates after start/stop
- [ ] **Error Handling:** Often missing API quota handling — test with rate limiting
- [ ] **Scope Handling:** Often missing graceful degradation — test with partially denied permissions
- [ ] **Session Management:** Often missing enterprise policy handling — test with Google Workspace account

## Recovery Strategies

| Pitfall | Recovery Cost | Recovery Steps |
|---------|---------------|----------------|
| Missing refresh tokens | LOW | Re-prompt user with `prompt: 'consent'`, store new token |
| Exposed client_secret | HIGH | Rotate credentials in Cloud Console, update all deployments, audit access logs |
| API quota exceeded | LOW | Implement backoff, wait for quota reset, cache responses |
| Session policy violation | MEDIUM | Implement re-auth flow, preserve user context during re-authentication |
| Async operation failures | MEDIUM | Poll operation status, show user operation progress, allow cancellation |

## Pitfall-to-Phase Mapping

| Pitfall | Prevention Phase | Verification |
|---------|------------------|--------------|
| Missing Refresh Token | Phase 2: OAuth Implementation | Verify refresh_token present in all auth responses |
| Exposed Credentials | Phase 2: OAuth Implementation | Code review: grep for "client_secret" in frontend code |
| Granular Permissions | Phase 2: OAuth Implementation | Test auth with partially denied scopes |
| Session Control Policies | Phase 3: VM Integration | Test with Google Workspace account with session controls |
| Async VM Operations | Phase 4: VM Management | Verify VM status changes after start/stop operations |
| API Quotas | Phase 3: VM Integration | Load test with 20+ VMs, monitor for 429 errors |
| Testing Mode Expiration | Phase 2: OAuth Implementation | Check OAuth consent screen publishing status |

## Sources

- [Google OAuth 2.0 for Web Server Applications](https://developers.google.com/identity/protocols/oauth2/web-server) - Official documentation
- [Google OAuth 2.0 Overview](https://developers.google.com/identity/protocols/oauth2) - Token expiration and refresh policies
- [GCP Compute Engine API Reference](https://cloud.google.com/compute/docs/reference/rest/v1) - Asynchronous operations
- [GCP API Best Practices](https://cloud.google.com/compute/docs/api/best-practices) - Quota handling and batch operations
- [Google OAuth Policies](https://developers.google.com/identity/protocols/oauth2/policies) - Security requirements

---
*Pitfalls research for: GCP OAuth Dashboard with Compute Engine Integration*  
*Researched: 2026-02-27*
