# Testing Patterns

**Analysis Date:** 2026-02-26

## Test Framework Status

**Current State:** No tests implemented

**Test Runner:** Bun built-in test runner
- Command: `bun test`
- Configured in `package.json` scripts
- No test files exist in the codebase

**Missing Infrastructure:**
- No `*.test.ts` or `*.test.tsx` files
- No `*.spec.ts` or `*.spec.tsx` files
- No test configuration files (no `vitest.config.ts`, `jest.config.js`, etc.)
- No testing libraries in dependencies (no `@testing-library/react`, no `vitest`, no `jest`)

## Test File Organization (Recommended)

**Location:**
- Co-located pattern recommended: `Component.test.tsx` alongside `Component.tsx`
- Or `__tests__/` directory within `src/`

**Naming:**
- `ComponentName.test.tsx` for component tests
- `utilityName.test.ts` for utility tests
- `*.spec.ts` acceptable alternative

**Structure:**
```
src/
├── components/
│   ├── Header.tsx
│   ├── Header.test.tsx     <-- proposed
│   ├── MetricCard.tsx
│   └── MetricCard.test.tsx <-- proposed
├── data/
│   ├── demoData.ts
│   └── demoData.test.ts    <-- proposed
└── App.tsx
    └── App.test.tsx        <-- proposed
```

## Test Structure (Proposed)

**Bun Test Pattern:**
```typescript
import { describe, it, expect } from 'bun:test';
import { render, screen } from '@testing-library/react';
import { Header } from './Header';

describe('Header', () => {
  it('renders system overview title', () => {
    render(<Header 
      lastUpdated={new Date()} 
      onRefresh={() => {}} 
      isRefreshing={false}
      onMenuToggle={() => {}}
    />);
    
    expect(screen.getByText('System Overview')).toBeDefined();
  });
});
```

**Unit Test Patterns:**
```typescript
import { describe, it, expect } from 'bun:test';
import { formatBytes, formatNumber, getStatusColor } from './demoData';

describe('demoData utilities', () => {
  describe('formatBytes', () => {
    it('formats megabytes', () => {
      expect(formatBytes(512)).toBe('512.0 MB');
    });

    it('formats gigabytes', () => {
      expect(formatBytes(2048)).toBe('2.0 GB');
    });
  });

  describe('getStatusColor', () => {
    it('returns emerald for running', () => {
      expect(getStatusColor('running')).toBe('bg-emerald-400');
    });

    it('returns rose for stopped', () => {
      expect(getStatusColor('stopped')).toBe('bg-rose-400');
    });
  });
});
```

## Mocking (Proposed)

**Framework:** Bun built-in mocking

**Patterns:**
```typescript
import { describe, it, expect, mock } from 'bun:test';

// Mock function
const mockOnRefresh = mock(() => {});

// Mock module
mock.module('../data/demoData', () => ({
  generateDemoData: () => mockVMData,
}));
```

**What to Mock:**
- Data generation functions (`generateDemoData`)
- Timers for interval testing (`setInterval`)
- Browser APIs if needed

**What NOT to Mock:**
- React itself
- React Router (use MemoryRouter for tests)
- Standard browser features available in test environment

## Fixtures and Factories (Proposed)

**Test Data Location:**
- `src/test/fixtures/` directory
- Or co-located in test files for simple cases

**Factory Pattern:**
```typescript
// src/test/fixtures/vmInstances.ts
import type { VMInstance } from '../../data/demoData';

export const createMockVM = (overrides?: Partial<VMInstance>): VMInstance => ({
  id: 'vm-test-1',
  name: 'test-instance',
  zone: 'us-central1-a',
  status: 'running',
  machineType: 'e2-standard-2',
  ip: '10.0.0.1',
  uptime: '1 day',
  cpu: { usage: 50, cores: 2 },
  memory: { used: 4, total: 8, usage: 50 },
  disk: { read: 0, write: 0, total: 100, used: 20 },
  network: { sent: 0, received: 0 },
  cost: 50.00,
  cpuHistory: [45, 50, 55, 50, 48, 52, 50],
  memoryHistory: [48, 50, 52, 50, 49, 51, 50],
  ...overrides,
});
```

## Coverage (Proposed)

**Requirements:** No current target set

**Bun Coverage:**
```bash
# Run tests with coverage
bun test --coverage
```

**Recommended Coverage Targets:**
- Utilities: 90%+ (formatBytes, formatNumber, getStatusColor)
- Components: 70%+ (rendering, interactions)
- App.tsx: Basic smoke tests

## Test Types (Recommended)

**Unit Tests:**
- Utility functions in `demoData.ts`
- Helper functions
- Pure component rendering

**Integration Tests:**
- Component interactions (selecting VM updates detail panel)
- Route navigation
- State updates

**E2E Tests:**
- Not configured
- Consider Playwright for critical user flows

## Testing Setup (Recommended)

**Install Dependencies:**
```bash
bun add -d @testing-library/react @testing-library/jest-dom happy-dom
```

**Configure Test Environment:**
Create `bunfig.toml`:
```toml
[test]
preload = "./src/test/setup.ts"
```

Create `src/test/setup.ts`:
```typescript
import { expect } from 'bun:test';
import * as matchers from '@testing-library/jest-dom/matchers';

expect.extend(matchers);
```

## Common Test Patterns (Proposed)

**Async Testing:**
```typescript
import { describe, it, expect } from 'bun:test';

describe('async operations', () => {
  it('handles async updates', async () => {
    const result = await someAsyncOperation();
    expect(result).toBeDefined();
  });
});
```

**Component Interaction Testing:**
```typescript
import { describe, it, expect } from 'bun:test';
import { render, screen, fireEvent } from '@testing-library/react';

describe('VMTable', () => {
  it('calls onSelect when row clicked', () => {
    const onSelect = mock(() => {});
    render(<VMTable instances={mockInstances} selectedId={null} onSelect={onSelect} />);
    
    fireEvent.click(screen.getByText('production-web-01'));
    expect(onSelect).toHaveBeenCalledWith('vm-1');
  });
});
```

**Memo Testing:**
```typescript
import { describe, it, expect } from 'bun:test';
import { render } from '@testing-library/react';

describe('Memoized components', () => {
  it('does not re-render when props unchanged', () => {
    const renderCount = { value: 0 };
    
    const TestComponent = memo(() => {
      renderCount.value++;
      return <div>Test</div>;
    });
    
    const { rerender } = render(<TestComponent data="same" />);
    rerender(<TestComponent data="same" />);
    
    expect(renderCount.value).toBe(1);
  });
});
```

## Test Coverage Gaps (Current)

**Critical Untested Areas:**

1. **Data Utilities** - `src/data/demoData.ts`
   - `formatBytes()` - no test coverage
   - `formatNumber()` - no test coverage
   - `getStatusColor()` - no test coverage
   - `getMetricColor()` - no test coverage
   - `generateDemoData()` - no test coverage

2. **Components** - `src/components/`
   - `Header.tsx` - no test coverage
   - `Sidebar.tsx` - no test coverage
   - `MetricCard.tsx` - no test coverage
   - `VMCard.tsx` (VMCard, VMTable, VMTableRow) - no test coverage
   - `Charts.tsx` (LineChart, BarChart, NetworkChart) - no test coverage

3. **App Logic** - `src/App.tsx`
   - `simulateMetricsUpdate()` - no test coverage
   - `DashboardView` - no test coverage
   - `DetailPanel` - no test coverage
   - `EventLog` - no test coverage
   - `PlaceholderView` - no test coverage

4. **Performance Hooks**
   - `useMemo` calculations - no test coverage
   - `useCallback` handlers - no test coverage
   - `memo()` component behavior - no test coverage

**Risk Assessment:**
- **High:** Core calculation logic untested
- **Medium:** Component rendering untested
- **Low:** Visual-only components

**Priority for Adding Tests:**
1. Utility functions (formatBytes, getStatusColor)
2. VM data transformations
3. Component rendering (smoke tests)
4. User interactions (click handlers)
5. Performance regression tests

---

*Testing analysis: 2026-02-26*
