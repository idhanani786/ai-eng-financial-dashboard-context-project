# Frontend Conventions and Guidelines

**Purpose**: Documented frontend conventions for consistent development. AI agents should follow these when creating or modifying React/TypeScript code.

**Last Updated**: Phase 4 Memory Bank

---

## Component Organization

### Directory Structure
```
frontend/
├── src/
│   ├── components/
│   │   └── dashboard/           # Feature-organized components
│   │       ├── dashboard-header.tsx
│   │       ├── kpi-row.tsx
│   │       ├── income-outcome-chart.tsx
│   │       └── profit-percent-chart.tsx
│   ├── lib/
│   │   ├── financial-types.ts    # Type definitions
│   │   └── financial-utils.ts    # Calculation utilities
│   ├── App.tsx                   # Main component
│   └── index.css                 # Tailwind + custom properties
└── package.json
```

**Evidence**: Directory structure verified in phase2_findings.md

### Component Patterns

**Functional Components with TypeScript**:
```typescript
// Example: Reusable UI component
export function KPICard({
  label,
  value,
  badgeColor,
}: {
  label: string;
  value: string | number;
  badgeColor: 'income' | 'outcome' | 'profit';
}): JSX.Element {
  return (
    <div className={`badge badge-${badgeColor}`}>
      <span className="label">{label}</span>
      <span className="value">{value}</span>
    </div>
  );
}
```

**Evidence**: [frontend/src/components/KPICard.tsx](/frontend/src/components/KPICard.tsx)

---

## TypeScript Conventions

### Type Definitions

**Location**: [frontend/src/lib/financial-types.ts](/frontend/src/lib/financial-types.ts)

**Naming Conventions**:
- **Interfaces/Types**: PascalCase (e.g., `FinancialMovement`, `KPIMetrics`)
- **Union Types**: String literals for categorical data
  ```typescript
  export type OperationType = 'income' | 'outcome'
  export type BusinessType = 'B2B' | 'B2C'
  export type Category = 'Salary' | 'Rent' | 'Utilities' | /* ... */
  ```

**Core Types** (never rename without coordinating backend changes):
```typescript
export interface FinancialMovement {
  create_date: string    // ISO date (YYYY-MM-DD)
  amount: number         // Currency amount
  operation_type: OperationType  // 'income' | 'outcome'
  category: Category     // Category string
  business_type: BusinessType    // 'B2B' | 'B2C'
}

export interface KPIMetrics {
  totalIncome: number
  totalOutcome: number
  profit: number
  profitPercent: number  // Percentage, 0-100 (or negative)
}

export interface MonthlyDataPoint {
  month: string        // "2026-11" format
  income: number
  outcome: number
  profit: number
  profitPercent: number
}
```

**Evidence**: [financial-types.ts](/frontend/src/lib/financial-types.ts) lines 1-23

### Function Naming

**Conventions**:
- **Helper Functions**: camelCase (e.g., `computeKPIs`, `computeMonthlyData`, `fetchFinancialData`)
- **React Hooks**: Follow React convention (`useEffect`, `useState`, custom hooks with `use` prefix)
- **Event Handlers**: camelCase (e.g., `handleClick`, `handleSubmit`)

**Examples**:
```typescript
// financial-utils.ts
export function computeKPIs(movements: FinancialMovement[]): KPIMetrics
export function computeMonthlyData(movements: FinancialMovement[]): MonthlyDataPoint[]
export function fetchFinancialData(): Promise<FinancialMovement[]>

// App.tsx
useEffect(() => { /* fetch data */ }, [])
const handleDataFetch = async () => { /* ... */ }
```

**Evidence**: [financial-utils.ts](/frontend/src/lib/financial-utils.ts)

---

## Styling and UI

### Tailwind CSS

**Location**: [frontend/src/index.css](/frontend/src/index.css)

**Conventions**:
- Utility-based styling with Tailwind classes
- Custom CSS properties for financial badge colors
- Dark mode support via media queries

**Custom Properties**:
```css
:root {
  --background: oklch(0.97 0.005 240);
  --foreground: oklch(0.15 0.01 240);
  --card: oklch(1 0 0);
  --income-badge: oklch(0.6 0.2 142);  /* Green for income */
  --outcome-badge: oklch(0.6 0.2 25);  /* Red for outcome */
  --profit-badge: oklch(0.6 0.2 220);  /* Blue for profit */
}

@media (prefers-color-scheme: dark) {
  :root {
    --background: oklch(0.15 0.01 240);
    --foreground: oklch(0.97 0.005 240);
    /* ... */
  }
}
```

**Badge Classes**:
```html
<div class="badge badge-income">Income: $5,000</div>
<div class="badge badge-outcome">Outcome: $1,200</div>
<div class="badge badge-profit">Profit: 76%</div>
```

**Evidence**: [index.css](/frontend/src/index.css) with CSS custom properties

### Component Styling

**Example**:
```typescript
export function KPICard({ label, value, badgeColor }) {
  return (
    <div className={`
      p-4 rounded-lg border
      bg-card border-card
      badge badge-${badgeColor}
    `}>
      {label}: {value}
    </div>
  );
}
```

---

## Data Fetching and State Management

### Fetching from `/api/metrics`

**Location**: [App.tsx](/frontend/src/App.tsx) lines 14-21

**Pattern**:
```typescript
useEffect(() => {
  const fetchData = async () => {
    try {
      const response = await fetch('/api/metrics');
      const movements: FinancialMovement[] = await response.json();
      setMovements(movements);
    } catch (error) {
      console.error('Failed to fetch metrics:', error);
    }
  };
  fetchData();
}, []);
```

**Key Points**:
- `/api` resolves to `http://backend:8000` in Docker Compose (via Vite proxy)
- For production, use `VITE_API_BASE_URL` environment variable
- Always type the response as `FinancialMovement[]`
- Handle errors gracefully

**Evidence**: [App.tsx](/frontend/src/App.tsx)

### Computing Metrics

**Location**: [financial-utils.ts](/frontend/src/lib/financial-utils.ts)

**Pattern** (with division-by-zero guard):
```typescript
export function computeKPIs(movements: FinancialMovement[]): KPIMetrics {
  const totalIncome = movements
    .filter((m) => m.operation_type === "income")
    .reduce((sum, m) => sum + m.amount, 0);
  
  const totalOutcome = movements
    .filter((m) => m.operation_type === "outcome")
    .reduce((sum, m) => sum + m.amount, 0);
  
  const profit = totalIncome - totalOutcome;
  
  // Guard: prevent division by zero
  const profitPercent = totalIncome > 0 ? (profit / totalIncome) * 100 : 0;
  
  return { totalIncome, totalOutcome, profit, profitPercent };
}
```

**Key Points**:
- Always include division-by-zero guards
- Never display `NaN` or `Infinity`
- Zero-income months return `profitPercent: 0`

**Evidence**: [financial-utils.ts](/frontend/src/lib/financial-utils.ts) lines 54-65

---

## Testing

### Test Framework: vitest

**Commands**:
```bash
npm run test              # Run tests once
npm run test:watch       # Watch mode
npm run test:coverage    # Coverage report
```

**Example Test**:
```typescript
// financial-utils.test.ts
import { describe, it, expect } from 'vitest';
import { computeKPIs, computeMonthlyData } from './financial-utils';

describe('computeKPIs', () => {
  it('computes KPIs correctly', () => {
    const movements: FinancialMovement[] = [
      {
        create_date: '2026-11-01',
        amount: 5000,
        operation_type: 'income',
        category: 'Salary',
        business_type: 'B2B',
      },
      {
        create_date: '2026-11-01',
        amount: 1200,
        operation_type: 'outcome',
        category: 'Rent',
        business_type: 'B2B',
      },
    ];
    
    const kpis = computeKPIs(movements);
    expect(kpis.totalIncome).toBe(5000);
    expect(kpis.totalOutcome).toBe(1200);
    expect(kpis.profit).toBe(3800);
    expect(kpis.profitPercent).toBeCloseTo(76, 1);
  });

  it('handles zero income without NaN', () => {
    const movements: FinancialMovement[] = [];
    const kpis = computeKPIs(movements);
    expect(kpis.profitPercent).toBe(0);
    expect(Number.isNaN(kpis.profitPercent)).toBe(false);
  });
});
```

**Evidence**: Testing patterns documented in phase2_findings.md, Convention 7

---

## Environment Variables

### VITE_API_BASE_URL

**Purpose**: Override backend URL for non-Docker deployments

**Definition Location**: [frontend/.env.example](/frontend/.env.example)

**Usage**:
```bash
# Docker Compose (dev mode)
docker compose up --build
# Vite proxy handles /api calls; variable not needed

# Standalone build
export VITE_API_BASE_URL=http://localhost:8000
npm run build
npx serve dist/

# Production
export VITE_API_BASE_URL=https://api.production.example.com
npm run build
# Deploy dist/
```

**Code Example**:
```typescript
// Should use variable; pattern:
const apiBase = import.meta.env.VITE_API_BASE_URL || '/api';
const url = `${apiBase}/metrics`;
```

**Evidence**: [frontend/.env.example](/frontend/.env.example), [vite.config.ts](/frontend/vite.config.ts) line 12

---

## Common Patterns

### Error Handling
```typescript
try {
  const data = await fetchFinancialData();
  setMovements(data);
} catch (error) {
  console.error('Error:', error);
  setError(error.message);  // Show to user
}
```

### Conditional Rendering
```typescript
if (!movements.length) {
  return <div>No data available</div>;
}

return (
  <div>
    {movements.map((m) => (
      <div key={m.create_date}>{m.amount}</div>
    ))}
  </div>
);
```

### Memoization (if needed for performance)
```typescript
import { useMemo } from 'react';

export function Dashboard({ movements }: { movements: FinancialMovement[] }) {
  const kpis = useMemo(() => computeKPIs(movements), [movements]);
  return <KPIDisplay {...kpis} />;
}
```

---

## Related Documents

- [phase2_findings.md](/phase2_findings.md): Frontend conventions verified
- [.agents/rules/02-api-contract-stability.md](/.agents/rules/02-api-contract-stability.md): API contract rules
- [.agents/rules/05-environment-variable-overrides.md](/.agents/rules/05-environment-variable-overrides.md): Environment variable usage

---

**Last Updated**: Phase 4 Memory Bank  
**Scope**: Frontend development conventions
