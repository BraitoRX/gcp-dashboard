# Technology Stack

**Project:** GCP Dashboard with Google OAuth and Compute Engine Integration  
**Researched:** 2026-02-27  
**Confidence:** HIGH

## Recommended Stack

### Core Backend Technologies

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| Node.js | 22+ LTS | Runtime | Current LTS with native fetch, stable ESM support, and 2+ years of support. Required for Express 5. |
| Express | ^5.2.1 | Web framework | Now the default npm version with official LTS timeline. Better async error handling, improved routing, and security patches over v4. |
| TypeScript | ~5.9.3 | Type safety | Consistent with frontend, enables compile-time checking for GCP API responses and auth flows. |

### Google Cloud & OAuth

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| googleapis | ^144.0.0 | Google API client | Official Google library. Includes OAuth2 client AND Compute Engine API in single package. Provides auto-generated TypeScript definitions. |
| crypto (node) | built-in | State generation | Secure random state for CSRF protection in OAuth flow. No external dependency needed. |

### Security & Middleware

| Library | Version | Purpose | Why |
|---------|---------|---------|-----|
| cors | ^2.8.6 | CORS handling | Standard Express middleware. Required for frontend (port 5173) → backend (port 3001) communication during development. |
| express-session | ^1.18.1 | Session management | Secure httpOnly cookie-based sessions for storing OAuth tokens server-side. Prevents XSS token theft. |
| helmet | ^8.0.0 | Security headers | Sets 11 security headers including CSP, HSTS, X-Frame-Options. Essential for production OAuth apps. |
| dotenv | ^17.3.1 | Environment config | Zero-dependency, industry standard. Loads .env before other imports. Supports multiline values for private keys. |

### Development Tools

| Tool | Purpose | Notes |
|------|---------|-------|
| @types/express | ^5.0.0 | Type definitions for Express 5 |
| @types/express-session | ^1.18.0 | Type definitions for sessions |
| @types/cors | ^2.8.17 | Type definitions for CORS |
| nodemon | ^3.1.9 | Auto-restart dev server | Or use `bun --watch` with Bun runtime |
| concurrently | ^9.1.2 | Run frontend + backend together | `npm run dev` starts both servers |

## Installation

### Core Dependencies
```bash
npm install express googleapis cors express-session helmet dotenv
```

### TypeScript Definitions
```bash
npm install -D @types/express @types/express-session @types/cors @types/node nodemon concurrently
```

### Frontend Proxy (Vite)
Add to `vite.config.ts` for development:
```typescript
export default {
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
}
```

## GCP OAuth 2.0 Scopes

| Scope | Purpose | When Required |
|-------|---------|---------------|
| `https://www.googleapis.com/auth/compute.readonly` | List VM instances, view status/metrics | MVP - VM viewing only |
| `https://www.googleapis.com/auth/compute` | Start/stop/create VM instances | Full management features |
| `https://www.googleapis.com/auth/userinfo.profile` | Get user name/profile | Display logged-in user |
| `https://www.googleapis.com/auth/userinfo.email` | Get user email | Identify user |

**Recommendation:** Start with `compute.readonly` + `userinfo.profile` for MVP. Add `compute` scope later for management operations. Use incremental authorization.

## Project Structure

```
gcp-dashboard/
├── src/                      # Frontend (React 19 + Vite)
├── server/                   # Backend (Express + TypeScript)
│   ├── index.ts             # Entry point, middleware setup
│   ├── routes/
│   │   ├── auth.ts          # OAuth flow endpoints
│   │   └── compute.ts       # GCP Compute Engine proxy
│   ├── middleware/
│   │   ├── auth.ts          # Token validation middleware
│   │   └── errorHandler.ts  # Global error handling
│   └── types/
│       └── index.ts         # Shared TypeScript types
├── .env                      # Environment variables (gitignored)
├── package.json             # Frontend deps + scripts
└── server/package.json      # Backend deps (separate or merged)
```

## Environment Variables

Create `.env` in project root:

```env
# Server
PORT=3001
NODE_ENV=development
SESSION_SECRET=generate_random_string_min_32_chars

# Google OAuth
GOOGLE_CLIENT_ID=your_client_id_from_cloud_console
GOOGLE_CLIENT_SECRET=your_client_secret_from_cloud_console
GOOGLE_REDIRECT_URI=http://localhost:3001/auth/callback

# Optional: Session config
SESSION_MAX_AGE=86400000
```

**Generate session secret:**
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## Alternatives Considered

| Category | Recommended | Alternative | Why Not Alternative |
|----------|-------------|-------------|---------------------|
| Web Framework | Express 5 | Fastify | Fastify is faster but Express has larger ecosystem, more GCP examples, and team familiarity with middleware pattern. |
| API Client | googleapis | @google-cloud/compute | @google-cloud/compute is more modern but requires separate auth setup. googleapis provides OAuth2 + Compute in one package with better docs. |
| Auth Flow | Server-side OAuth | Firebase Auth | Firebase Auth is easier but adds vendor lock-in and doesn't provide GCP access tokens needed for Compute Engine API. |
| Session Store | Memory (dev) / Redis (prod) | JWT in localStorage | localStorage is vulnerable to XSS. Server-side sessions with httpOnly cookies are the OAuth 2.0 security best practice. |
| Token Storage | express-session | cookie-session | cookie-session stores data in client cookie (4KB limit, exposed to client). express-session stores only session ID in cookie, data server-side. |

## What NOT to Use

| Avoid | Why | Use Instead |
|-------|-----|-------------|
| passport-google-oauth20 | Adds unnecessary abstraction layer, last updated 3 years ago, relies on deprecated passport strategies | googleapis OAuth2 client directly - official, maintained, full TypeScript support |
| Client-side OAuth (implicit flow) | Google deprecated implicit flow for security reasons. Tokens exposed to XSS. | Server-side authorization code flow with PKCE (handled by googleapis) |
| Storing tokens in localStorage | Vulnerable to XSS attacks. Any JS can steal tokens. | httpOnly cookies via express-session |
| @google-cloud/compute alone | Doesn't include OAuth2 flow handling. Would need google-auth-library anyway. | googleapis (includes both) |
| Express 4.x | Maintenance mode only. No new features, only critical security fixes. | Express 5.x (now default on npm) |

## Version Compatibility

| Package | Compatible With | Notes |
|---------|-----------------|-------|
| express@5.2.1 | node@18+ | Express 5 requires Node 18+ for native fetch and other features |
| googleapis@144.0.0 | node@18+ | Uses native fetch internally as of v140+ |
| express-session@1.18.1 | express@4.17+ \| 5.x | Fully compatible with Express 5 |

## Security Considerations

1. **State Parameter:** Always use `state` parameter in OAuth flow to prevent CSRF. Store in session, validate in callback.
2. **Token Refresh:** Set `access_type: 'offline'` to get refresh token. Store refresh token securely, never expose to client.
3. **Scope Limiting:** Request minimum scopes needed. Use incremental authorization - start with readonly, add compute scope when needed.
4. **Session Security:** 
   - Set `secure: true` in production (HTTPS only)
   - Set `httpOnly: true` (no JS access)
   - Set `sameSite: 'lax'` (CSRF protection)
   - Use strong SESSION_SECRET (256-bit minimum)
5. **CORS:** Restrict `origin` in production to your frontend domain only. Never use `*` with credentials.

## Development Workflow

```bash
# Install all dependencies
npm install

# Start backend only
npm run server:dev

# Start frontend only
npm run dev

# Start both (concurrently)
npm run dev:full
```

## Production Deployment

1. **Session Store:** Replace memory store with Redis or database (connect-redis, session-file-store)
2. **HTTPS:** Required for secure cookies. Use reverse proxy (nginx, Caddy) or cloud load balancer.
3. **Environment:** Set `NODE_ENV=production` to enable Express production mode (optimized)
4. **Secrets:** Use cloud secret manager (Google Secret Manager, AWS Secrets Manager) instead of .env files
5. **Build:** Compile TypeScript before deployment: `tsc -p server/tsconfig.json`

## Sources

- Express 5 LTS announcement: https://expressjs.com/2025/03/31/v5-1-latest-release.html
- Google OAuth 2.0 Web Server flow: https://developers.google.com/identity/protocols/oauth2/web-server
- googleapis Node.js client: https://github.com/googleapis/google-api-nodejs-client
- Google Auth Library (archived, moved to google-cloud-node-core): https://github.com/googleapis/google-auth-library-nodejs
- Express security best practices: https://expressjs.com/en/advanced/best-practice-security.html
- CORS middleware docs: https://www.npmjs.com/package/cors
- dotenv documentation: https://www.npmjs.com/package/dotenv

---
*Stack research for: GCP Dashboard with OAuth & Compute Engine*  
*Researched: 2026-02-27*  
*Confidence: HIGH - All recommendations verified with official documentation and current versions as of Feb 2025*
