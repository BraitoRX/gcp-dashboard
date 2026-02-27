# Architecture

**Analysis Date:** 2026-02-26

## Pattern Overview

**Overall:** Single-Page Application (SPA) with Component-Based Architecture

**Key Characteristics:**
- React 19 functional components with hooks
- Performance-optimized with `memo` and `useMemo` throughout
- Client-side routing via react-router-dom v7
- Static demo data with simulated real-time updates
- Responsive design with mobile-first CSS Grid layout
- No backend - fully client-side with mock data generation

## Layers

**Presentation Layer:**
- Purpose: UI rendering and user interaction handling
- Location: `src/components/`
- Contains: React components, styled with Tailwind CSS
- Depends on: Data layer for types and demo data
- Used by: App.tsx for composition

**Data Layer:**
- Purpose: Type definitions and mock data generation
- Location: `src/data/demoData.ts`
- Contains: TypeScript interfaces, demo data arrays, utility functions
- Depends on: Nothing (pure data)
- Used by: All components via imports

**Application Layer:**
- Purpose: State management, routing, and business logic
- Location: `src/App.tsx`
- Contains: Main application state, route definitions, data transformation
- Depends on: Presentation components, Data layer
- Used by: Entry point `src/main.tsx`

## Data Flow

**Dashboard Data Flow:**

1. `App.tsx` initializes state with `generateDemoData()` on mount
2. 5-second interval triggers `simulateMetricsUpdate()` via `useEffect`
3. State updates flow down through props to child components
4. User selections trigger callbacks that update `selectedInstanceId` state
5. Derived state calculated via `useMemo` for metrics (avgCpu, avgMemory, totalCost)

**Route Flow:**

1. `BrowserRouter` wraps application in `main.tsx`
2. `Routes` component in `App.tsx` defines path-to-view mapping
3. Navigation links in `Sidebar.tsx` trigger route changes
4. Placeholder views rendered for unimplemented routes

**State Management:**
- Local component state via `useState` hooks
- No global state management (Redux, Zustand, etc.)
- Memoized callbacks via `useCallback` to prevent unnecessary re-renders
- State lifted to `App.tsx` and passed down as props

## Key Abstractions

**Component Memoization:**
- Purpose: Prevent unnecessary re-renders during 5-second metric updates
- Examples: `src/components/VMCard.tsx`, `src/components/MetricCard.tsx`, `src/components/Charts.tsx`
- Pattern: All components wrapped with `memo()`, computed values with `useMemo()`

**Data Types:**
- Purpose: Strong typing for VM instance data
- Location: `src/data/demoData.ts`
- Pattern: Single `VMInstance` interface with nested resource objects (cpu, memory, disk, network)

**Responsive View Components:**
- Purpose: Conditional rendering for mobile vs desktop
- Examples: `DashboardView` renders `VMTable` (desktop) or `VMCard` grid (mobile)
- Pattern: CSS-based display toggles with `hidden sm:block` / `sm:hidden`

**Visualization Components:**
- Purpose: Reusable chart primitives
- Location: `src/components/MetricCard.tsx` (Sparkline, Gauge, ProgressBar)
- Pattern: SVG-based with memoized path calculations

## Entry Points

**Application Bootstrap:**
- Location: `src/main.tsx`
- Triggers: DOM `root` element mount
- Responsibilities: React root creation, StrictMode wrapper, BrowserRouter initialization

**HTML Entry:**
- Location: `index.html`
- Triggers: Browser page load
- Responsibilities: Root div mounting point, Vite script injection

**Route Entry Points:**
- `/` → `DashboardView` component (main functionality)
- `/compute` → `PlaceholderView` (unimplemented)
- `/analytics` → `PlaceholderView` (unimplemented)
- `/settings` → `PlaceholderView` (unimplemented)

## Error Handling

**Strategy:** TypeScript compile-time safety with strict config

**Patterns:**
- Strict TypeScript configuration (`strict: true`, `noUnusedLocals: true`)
- Non-null assertion operator for DOM element access (`document.getElementById('root')!`)
- Defensive fallbacks for optional values (`instance?.id || null`)

**No Runtime Error Boundaries:**
- No ErrorBoundary components implemented
- Crashes will unmount entire application

## Cross-Cutting Concerns

**Logging:** Console-only, no structured logging framework

**Validation:** TypeScript compile-time validation only

**Authentication:** Simulated - static user display in sidebar (`admin@project-x`)

**Performance Optimizations:**
- Component-level memoization via `React.memo`
- Memoized expensive calculations in `useMemo` hooks
- Memoized callback handlers via `useCallback`
- Immutable array operations (`.slice()` instead of spread for history arrays)

---

*Architecture analysis: 2026-02-26*
