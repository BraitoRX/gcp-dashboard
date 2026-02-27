# Codebase Structure

**Analysis Date:** 2026-02-26

## Directory Layout

```
gcp-dashboard/
├── src/
│   ├── components/          # React UI components
│   │   ├── Charts.tsx       # SVG chart primitives
│   │   ├── Header.tsx       # App header with refresh controls
│   │   ├── MetricCard.tsx   # Metric display cards + sparklines
│   │   ├── Sidebar.tsx      # Navigation sidebar
│   │   └── VMCard.tsx       # VM table and card components
│   ├── data/
│   │   └── demoData.ts      # Mock data and TypeScript interfaces
│   ├── assets/
│   │   └── react.svg        # Static assets
│   ├── App.tsx              # Main application component
│   ├── main.tsx             # React entry point
│   └── index.css            # Tailwind CSS imports + base styles
├── public/
│   └── vite.svg             # Public static assets
├── dist/                    # Build output (generated)
├── index.html               # HTML entry point
├── package.json             # Dependencies and scripts
├── vite.config.ts           # Vite build configuration
├── tsconfig.json            # TypeScript project references
├── tsconfig.app.json        # TypeScript app configuration
├── tsconfig.node.json       # TypeScript node configuration
├── eslint.config.js         # ESLint flat config
├── bun.lock                 # Bun lockfile
└── node_modules/            # Dependencies
```

## Directory Purposes

**src/components/:**
- Purpose: React functional components
- Contains: All UI components with memoization
- Key files: `VMCard.tsx`, `MetricCard.tsx`, `Sidebar.tsx`, `Header.tsx`, `Charts.tsx`

**src/data/:**
- Purpose: Static data and type definitions
- Contains: `VMInstance` interface, demo data generator, utility functions
- Key files: `demoData.ts`

**src/assets/:**
- Purpose: Static assets imported by components
- Contains: SVG logos and images

**public/:**
- Purpose: Files served directly without bundling
- Contains: `vite.svg` favicon

**dist/:**
- Purpose: Production build output
- Generated: Yes (by `bun run build`)
- Committed: No (in `.gitignore`)

## Key File Locations

**Entry Points:**
- `index.html`: HTML entry, mounts React app
- `src/main.tsx`: JavaScript entry, creates React root
- `src/App.tsx`: Root component with routing and state

**Configuration:**
- `vite.config.ts`: Vite + React + Tailwind plugins
- `tsconfig.app.json`: TypeScript strict mode, React JSX
- `eslint.config.js`: ESLint flat config with React hooks
- `package.json`: Bun scripts, React 19 deps

**Core Logic:**
- `src/App.tsx`: Main state container, routing, metric simulation
- `src/data/demoData.ts`: Data types and mock data

**Styling:**
- `src/index.css`: Tailwind CSS import, base font styles
- Tailwind v4 configuration via Vite plugin (no tailwind.config.js)

## Naming Conventions

**Files:**
- Components: PascalCase (`VMCard.tsx`, `MetricCard.tsx`)
- Utilities: camelCase (`demoData.ts`)
- Entry points: lowercase (`main.tsx`, `index.css`)

**Directories:**
- lowercase single words (`components/`, `data/`, `assets/`)

**Exports:**
- Components: Named exports (`export const Header`, `export const Sidebar`)
- Default export: Only `App.tsx` has `export default App`
- Types: Exported from `demoData.ts` (`export interface VMInstance`)

## Where to Add New Code

**New Feature (Dashboard Widget):**
- Primary code: `src/components/NewWidget.tsx`
- Import in: `src/App.tsx` for composition
- Add route: In `App.tsx` `<Routes>` section if needed

**New Component:**
- Implementation: `src/components/ComponentName.tsx`
- Pattern: Use `memo()` wrapper, define props interface

**New Data Types:**
- Add to: `src/data/demoData.ts`
- Export interface and any related utility functions

**New Routes:**
- Add route: `src/App.tsx` in `<Routes>` block
- Add navigation: `src/components/Sidebar.tsx` NavLink

**Utilities:**
- Add to: `src/data/demoData.ts` (existing utilities like `formatNumber`)
- Or create: `src/utils/` directory for complex utilities

## Special Directories

**node_modules/:**
- Purpose: Package dependencies
- Generated: Yes (via `bun install`)
- Committed: No

**dist/:**
- Purpose: Production build artifacts
- Generated: Yes (via `bun run build`)
- Committed: No

**.planning/:**
- Purpose: GSD analysis documents
- Created: By `/gsd-map-codebase` command
- Contains: `codebase/*.md` reference documents

---

*Structure analysis: 2026-02-26*
