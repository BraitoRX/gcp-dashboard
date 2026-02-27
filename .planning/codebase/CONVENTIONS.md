# Coding Conventions

**Analysis Date:** 2026-02-26

## Naming Patterns

**Files:**
- PascalCase for component files: `Header.tsx`, `MetricCard.tsx`, `VMCard.tsx`
- camelCase for utility/data files: `demoData.ts`
- `.tsx` extension for React components, `.ts` for utilities

**Functions:**
- PascalCase for React components: `function App()`, `const Header: React.FC`
- camelCase for utility functions: `generateDemoData()`, `formatBytes()`, `formatNumber()`
- Explicit function declarations for components, arrow functions for utilities

**Variables:**
- camelCase for local variables: `isSidebarOpen`, `selectedInstance`
- PascalCase for type definitions: `VMInstance`, `MetricCardProps`
- UPPER_SNAKE_CASE for constant objects: `Icons`, `colorMap` (but note: not used consistently)

**Types:**
- Interfaces for component props and data models: `interface VMInstance`, `interface HeaderProps`
- Type aliases for union types: `'running' | 'stopped' | 'provisioning'`
- Types exported from `demoData.ts` for reuse

## Code Style

**Formatting:**
- Implicitly uses default formatting (no Prettier config found)
- Consistent 2-space indentation
- Semicolons present
- Single quotes for strings

**Linting:**
- Tool: ESLint 9.x with `eslint.config.js`
- Extends: `@eslint/js`, `typescript-eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`
- Rules: React Hooks recommended, React Refresh for Vite, TypeScript recommended
- Run: `bun --bun eslint .`

**TypeScript Strictness:**
- Strict mode enabled in `tsconfig.app.json`
- `noUnusedLocals: true` - catches unused variables
- `noUnusedParameters: true` - catches unused parameters
- `verbatimModuleSyntax: true` - explicit type imports
- `noFallthroughCasesInSwitch: true` - switch exhaustiveness
- `noUncheckedSideEffectImports: true` - validates imports

## Import Organization

**Order observed:**
1. React imports: `import { StrictMode } from 'react'`
2. Third-party libraries: `import { BrowserRouter } from 'react-router-dom'`
3. Internal components: `import { Header } from './components/Header'`
4. Internal utilities/types: `import type { VMInstance } from './data/demoData'`
5. Styles: `import './index.css'`

**Path Aliases:**
- No path aliases configured (uses relative imports)
- Type imports use explicit `type` keyword: `import type { VMInstance }`

## Error Handling

**Patterns:**
- No explicit error boundaries found
- Defensive coding with null checks: `instances.find(i => i.id === selectedInstanceId) || null`
- Safe array access with fallbacks: `initialInstances[0]?.id || null`
- Non-null assertion for DOM elements: `document.getElementById('root')!`

## Logging

**Framework:** Console only (no logging library)

**Patterns:**
- No console.log statements found in source
- Static event log in UI component (`EventLog`)

## Comments

**When to Comment:**
- Performance optimization notes: `// Memoized Icons - prevents recreation on every render`
- Complex logic explanation: `// Memoized metrics update function with stable dependencies`
- Section markers: `/* Bundler mode */` in config files

**JSDoc/TSDoc:**
- Not used - relies on TypeScript interfaces for documentation

## Function Design

**Size:**
- Components range from 58 lines (`Header.tsx`) to 369 lines (`App.tsx`)
- Large `App.tsx` component suggests refactoring opportunity

**Parameters:**
- Destructured props in function signature: `({ lastUpdated, onRefresh })`
- Callback props typed explicitly: `onRefresh: () => void`, `onSelect: (id: string) => void`

**Return Values:**
- Explicit React.FC typing for components
- Implicit returns for JSX
- Utility functions have explicit return types via inference

## Module Design

**Exports:**
- Named exports preferred: `export const Header`, `export interface VMInstance`
- Default export only for App: `export default App`
- Multiple exports from single file acceptable

**Barrel Files:**
- Not used - direct imports to specific files

## React Patterns

**Component Structure:**
- Function components only (no class components)
- Explicit `React.FC<Props>` typing (Header, Sidebar)
- Anonymous function expressions with memo (MetricCard, VMCard)

**Performance Optimizations:**
- Extensive use of `memo()` for pure components
- `useMemo()` for expensive calculations
- `useCallback()` for stable function references
- Lazy initialization for state: `useState(() => generateDemoData())`

**State Management:**
- React hooks only (no external state management)
- `useState` for local component state
- Lifting state up to parent (`App.tsx`)

## CSS/Styling

**Approach:** Tailwind CSS v4

**Patterns:**
- Utility-first classes exclusively
- Responsive prefixes: `sm:`, `md:`, `lg:`, `hidden sm:block`
- Arbitrary values for specific colors: `bg-[#4285F4]`
- Custom color classes defined in component constants (`colorMap`, `bgClasses`)
- Consistent design tokens: rounded corners (`rounded-3xl`, `rounded-2xl`), spacing, typography

## Component Conventions

**Props Interface:**
```typescript
interface ComponentProps {
  prop1: string;
  prop2: number;
  onEvent: () => void;
}
```

**Component Signature:**
```typescript
// Named export with React.FC
export const Component: React.FC<ComponentProps> = ({ prop1, prop2 }) => { }

// Memoized anonymous export
export const Component = memo(function Component({ prop1, prop2 }: ComponentProps) { });
```

---

*Convention analysis: 2026-02-26*
