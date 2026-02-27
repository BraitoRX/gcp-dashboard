# Technology Stack

**Analysis Date:** 2026-02-26

## Languages

**Primary:**
- TypeScript 5.9.3 - All source code
- CSS - Styling via `src/index.css`
- HTML - Entry point at `index.html`

## Runtime

**Environment:**
- Browser (client-side only)
- Bun - JavaScript runtime for running Vite (`bun --bun vite`)

**Package Manager:**
- Bun - Lockfile: `bun.lock` present
- Scripts use `bun --bun` prefix for execution

## Frameworks

**Core:**
- React 19.2.0 - UI library
- React DOM 19.2.0 - DOM rendering
- React Router DOM 7.13.1 - Client-side routing

**Build/Dev:**
- Vite 7.3.1 - Build tool and dev server
- `@vitejs/plugin-react` 5.1.1 - React plugin for Vite

**Styling:**
- Tailwind CSS 4.2.1 - Utility-first CSS framework
- `@tailwindcss/vite` 4.2.1 - Vite plugin for Tailwind

**Icons:**
- lucide-react 0.475.0 - Icon library

## Key Dependencies

**Critical:**
- `react` ^19.2.0 - Core React library
- `react-dom` ^19.2.0 - React DOM bindings
- `react-router-dom` ^7.13.1 - SPA routing
- `lucide-react` ^0.475.0 - Icon components

**Infrastructure:**
- `tailwindcss` ^4.2.1 - CSS framework
- `vite` ^7.3.1 - Build system

## Development Dependencies

**TypeScript:**
- `typescript` ~5.9.3 - Type checking
- `@types/react` ^19.2.7 - React types
- `@types/react-dom` ^19.2.3 - React DOM types
- `@types/node` ^24.10.1 - Node.js types
- `typescript-eslint` ^8.48.0 - ESLint TypeScript integration

**Linting:**
- `eslint` ^9.39.1 - Linting framework
- `@eslint/js` ^9.39.1 - ESLint core
- `eslint-plugin-react-hooks` ^7.0.1 - React hooks rules
- `eslint-plugin-react-refresh` ^0.4.24 - React Fast Refresh rules
- `globals` ^16.5.0 - Global variable definitions

## Configuration

**TypeScript:**
- `tsconfig.json` - Root config with project references
- `tsconfig.app.json` - Application config (ES2022, strict mode)
- `tsconfig.node.json` - Node config for Vite

**Vite:**
- `vite.config.ts` - Configuration file
- Plugins: `@vitejs/plugin-react`, `@tailwindcss/vite`

**ESLint:**
- `eslint.config.js` - Flat config format
- Ignores: `dist` directory
- Applies to: `**/*.{ts,tsx}`
- Extends: recommended JS/TS, React hooks, React refresh

**Build:**
- Target: ES2022
- Module: ESNext
- JSX: `react-jsx` transform
- No emit (bundler handles output)

## Platform Requirements

**Development:**
- Bun runtime
- Modern browser with ES2022 support

**Production:**
- Static file hosting (SPA)
- Build output: `dist/` directory

## Available Scripts

```bash
bun run dev       # Start dev server (vite)
bun run build     # Production build (tsc + vite build)
bun run lint      # Run ESLint
bun run preview   # Preview production build
bun run test      # Run Bun tests
```

## Architecture Notes

- Single-page application (SPA)
- Client-side routing via React Router
- Demo data only (no backend API calls)
- Responsive design with mobile support
- Performance optimized with React.memo and useMemo

---

*Stack analysis: 2026-02-26*
