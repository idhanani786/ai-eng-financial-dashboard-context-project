# Rule 1: Synchronize Dashboard Header with Financial Data

**Priority**: Medium
**Category**: Frontend/Data Consistency
**Last Updated**: Phase 3 Refinement

## Directive

When modifying financial data generation logic or when dashboard header does not reflect actual transaction dates, **you must** update the dashboard to display the accurate reporting period derived from actual financial movements, using timezone-safe calendar dates without false "Full Year" labels.

## Background

**Risk Identified**: Dashboard header originally stated "2024 - Full Year" (hardcoded), but backend API returns dynamic 12-month financial movements. This creates user confusion if header doesn't match actual data span.

**Verification Date**: Phase 1 (December 1, 2026) confirmed data span: December 2025 through November 2026.

**Phase 3 Implementation**: Replaced hardcoded header with dynamic derivation from actual financial movements using timezone-safe ISO date parsing.

## Current Implementation

- **File**: [frontend/src/App.tsx](/frontend/src/App.tsx)
- **Line**: 37
- **Code**:
  ```typescript
  setReportingPeriod(deriveReportingPeriod(movements, false));
  ```

- **File**: [frontend/src/lib/financial-utils.ts](/frontend/src/lib/financial-utils.ts)
- **Lines**: 82-137
- **Function**: `deriveReportingPeriod(movements, isLoading?)`

- **File**: [frontend/src/components/dashboard/dashboard-header.tsx](/frontend/src/components/dashboard/dashboard-header.tsx)
- **Line**: 7
- **Code**: No hardcoded fallback; period prop value passed from App.tsx

## Technical Requirements

### Date Parsing (Timezone-Safe)
- **MUST**: Parse ISO dates (YYYY-MM-DD format) using string split, NOT `new Date()` constructor
  - ❌ `new Date(m.create_date).getFullYear()` → Can cause timezone shifts
  - ✅ `m.create_date.split("-").slice(0, 2).map(Number)` → Timezone-safe
- **MUST**: Extract year and month as separate numeric values
- **MUST**: Use these to create formatted labels (e.g., "Dec 2025")

### Reporting Period Labels
- **MUST**: Use format "MMM YYYY" for single month (e.g., "Jun 2026")
- **MUST**: Use format "MMM YYYY – MMM YYYY" for multi-month range (e.g., "Dec 2025 – Nov 2026")
- **MUST NOT**: Use "Full Year" label for partial-year data or single transactions
- **MUST NOT**: Use year-only format (e.g., "2026") or year ranges (e.g., "2025-2026")

### Loading and Empty States
- **MUST**: Return "Loading..." when `isLoading === true`
- **MUST**: Return "No transactions" when movements array is empty or null
- **MUST NOT**: Allow empty string or null to reach DashboardHeader component

### Date Validation
- **MUST**: Sort movements by year, then by month to find earliest and latest dates
- **MUST**: Handle unordered transaction data correctly
- **MUST**: Distinguish between single-month data and partial-year data:
  - Single month: Return just the month label (e.g., "May 2026")
  - Multiple months: Return date range (e.g., "Feb 2026 – Nov 2026")
- **MUST NOT**: Assume data spans full calendar year (12 consecutive months)

## Rule Application

### When This Rule Applies

1. **Initial implementation**: Dashboard header must reflect actual financial movements.
2. **Data generation changes**: If `generate_mock_movements()` or backend date logic changes.
3. **API contract changes**: If new financial movements are fetched from backend.
4. **Frontend calculation changes**: If `computeMonthlyData()` or financial date handling changes.

### What Must Happen

1. **Identify actual reporting period** from financial movements fetched from backend.
   - Find earliest and latest transaction dates
   - Use timezone-safe ISO date component parsing
   - Format as "MMM YYYY – MMM YYYY" or "MMM YYYY" for single month

2. **Update [frontend/src/App.tsx](/frontend/src/App.tsx) line 37** to call deriveReportingPeriod:
   ```typescript
   setReportingPeriod(deriveReportingPeriod(movements, false));
   ```

3. **Ensure [frontend/src/components/dashboard/dashboard-header.tsx](/frontend/src/components/dashboard/dashboard-header.tsx)** accepts dynamic prop:
   ```typescript
   export function DashboardHeader({ period = '' }: DashboardHeaderProps)
   ```
   - **MUST NOT** include hardcoded fallback like `= '2024 — Full Year'`

4. **Handle all edge cases** in `deriveReportingPeriod()`:
   - Empty movements: Return "No transactions"
   - Loading state: Return "Loading..."
   - Single transaction: Return single month (e.g., "May 2026")
   - Multiple months same year: Return range (e.g., "Feb 2026 – Nov 2026")
   - Multiple years: Return full range (e.g., "Dec 2025 – Nov 2026")

5. **Test all scenarios** (see Validation Method below)

## Validation Method

### Manual Verification
- [ ] Dashboard displays "Loading..." while data is fetched
- [ ] Dashboard displays "No transactions" when API returns empty array
- [ ] Dashboard displays correct month-year range for actual data
- [ ] Single-month data shows "MMM YYYY" format
- [ ] Multi-month data shows "MMM YYYY – MMM YYYY" format
- [ ] NO "Full Year" label appears for any partial-year data
- [ ] Component renders correctly with no TypeScript errors

### Automated Tests (Jest/Vitest)
```typescript
// Tests MUST include:
- deriveReportingPeriod returns "Loading..." when isLoading=true
- deriveReportingPeriod returns "No transactions" for empty array
- deriveReportingPeriod returns "May 2026" for single-month data
- deriveReportingPeriod returns "Dec 2025 – Nov 2026" for 12-month range
- deriveReportingPeriod handles 3+ year ranges correctly
- deriveReportingPeriod handles unordered transactions correctly
- Parsing uses string split, NOT new Date() constructor
```

### Build Verification
```bash
# MUST pass without TypeScript errors
npm run build

# MUST pass all tests
npm run test

# MUST pass via Docker
docker compose exec frontend npm run test
docker compose exec frontend npm run build
```

## Why This Rule Matters

**User Impact**: Dashboard header is the first thing users see. If it doesn't match actual data, users question data accuracy and may distrust the application.

**AI Agent Risk**: An agent could:
- Hardcode a new header string without checking actual data
- Use `new Date()` parsing and cause timezone mismatches
- Label partial-year data as "Full Year"
- Not handle empty/loading states
- Introduce breaking changes to DashboardHeader component

**Prevention**: This rule ensures headers always match actual financial data, use timezone-safe date handling, and cover all edge cases.

## Related Rules
- [Rule 02: API Contract Stability](/api-contract-stability.md) — CRITICAL: Never modify API field structure
- [Rule 03: Division-by-Zero Guards](/division-by-zero-guards.md) — Preserve financial calculation safety
- [Rule 04: Mock Data Time-Varying](/mock-data-time-varying.md) — Adapt to data changes
- [Rule 05: Environment Variables](/environment-variable-overrides.md) — Preserve VITE_API_BASE_URL
- [Rule 06: Debugger Limitations](/debugger-limitations.md) — Document breakpoint constraints

## Implementation Examples

### ✅ CORRECT: Timezone-safe parsing
```typescript
const [year, month] = m.create_date.split("-").slice(0, 2).map(Number);
const startLabel = `${monthNames[earliest.month - 1]} ${earliest.year}`;
```

### ❌ WRONG: Timezone-unsafe parsing
```typescript
const year = new Date(m.create_date).getFullYear(); // Can shift dates
const startLabel = `${earliest.year} - Full Year`; // False label for partial data
```

### ✅ CORRECT: Edge case handling
```typescript
if (isLoading) return "Loading...";
if (!movements || movements.length === 0) return "No transactions";
if (earliest.year === latest.year && earliest.month === latest.month)
  return startLabel; // Single month
```

### ❌ WRONG: Incomplete edge cases
```typescript
// Missing loading state check
// No null check for movements
// Always appends "Full Year" label
```

## Scope and Preservation Requirements (Critical)

### ✅ Minimal Scope: Dashboard Header ONLY

This rule applies **ONLY** to dashboard header period derivation. When implementing this rule, **you MUST preserve** all unrelated dashboard functionality:

#### Must Preserve
- ✅ All financial calculation functions (`computeKPIs`, `computeMonthlyData`)
- ✅ All chart components (IncomeOutcomeChart, **ProfitPercentChart**)
- ✅ Loading skeleton states for all components
- ✅ Error state handling and messaging
- ✅ KPIRow and chart prop contracts (especially `loading` prop)
- ✅ Month formatting for charts (e.g., "May 2026" not "2025-05")
- ✅ Null-based metrics state to distinguish errors from zero-income cases
- ✅ All original test cases for financial calculations
- ✅ All form

atter functions and their edge cases

#### Must NOT Remove/Break
- ❌ Do NOT remove `loading` state management
- ❌ Do NOT remove FinancialMovement type import
- ❌ Do NOT remove secondary charts (ProfitPercentChart)
- ❌ Do NOT remove loading props from child components
- ❌ Do NOT change KPIMetrics initial state to hardcoded values
- ❌ Do NOT remove original test cases for existing calculations
- ❌ Do NOT remove helper functions like `formatMonthYearLabel`

### Regression Prevention Checklist

Before considering Rule 01 implementation complete, **verify all of these**:

```
App.tsx Component Status:
  [ ] ProfitPercentChart imported (line 5)
  [ ] ProfitPercentChart rendered in JSX (lines 65-67)
  [ ] loading state declared with useState(true)
  [ ] loading state updated in finally block
  [ ] FinancialMovement type imported
  [ ] KPIRow receives loading prop
  [ ] IncomeOutcomeChart receives loading prop
  [ ] metrics state initialized as KPIMetrics | null (not hardcoded object)

financial-utils.ts Status:
  [ ] formatMonthYearLabel function exists (for chart month formatting)
  [ ] computeMonthlyData uses formatMonthYearLabel for month display
  [ ] computeKPIs preserved with all original logic
  [ ] formatCurrency and formatPercent preserved
  [ ] deriveReportingPeriod uses timezone-safe string split parsing

Test Coverage:
  [ ] Original computeKPIs tests preserved ("calculates totals and profit values")
  [ ] Original "returns 0 profitPercent when there is no income" test exists
  [ ] Original computeMonthlyData chronological test exists
  [ ] All formatter tests exist in "formatters" describe block
  [ ] New deriveReportingPeriod tests added (12+ test cases)
  [ ] January 1 date boundary test exists
  [ ] 24+ total tests passing

Validation:
  [ ] npm run test: 24/24 PASS
  [ ] npm run build: 0 TypeScript errors
  [ ] docker compose exec frontend npm run test: PASS
  [ ] docker compose exec frontend npm run build: PASS
  [ ] docker compose exec backend python -m pytest: PASS
```

### Phase 3 Regression Record

**Date Reviewed**: 2026-12-04
**Issues Found**: 7 regressions (removed unrelated functionality)
**Status**: ✅ ALL FIXED

| Issue | Removed | Restored | Evidence |
|-------|---------|----------|----------|
| ProfitPercentChart | ✅ Yes | ✅ Yes | App.tsx:5,65-67 |
| Loading state | ✅ Yes | ✅ Yes | App.tsx:27,40 |
| FinancialMovement type | ✅ Yes | ✅ Yes | App.tsx:8 |
| KPIRow loading prop | ✅ Yes | ✅ Yes | App.tsx:61 |
| IncomeOutcomeChart loading prop | ✅ Yes | ✅ Yes | App.tsx:66 |
| KPIMetrics null init | ✅ Yes | ✅ Yes | App.tsx:25 |
| Original test cases | ✅ Partial | ✅ Yes | financial-utils.test.ts |

## Related Files
- [frontend/src/App.tsx](/frontend/src/App.tsx) — Calls deriveReportingPeriod
- [frontend/src/lib/financial-utils.ts](/frontend/src/lib/financial-utils.ts) — Contains deriveReportingPeriod implementation
- [frontend/src/lib/financial-utils.test.ts](/frontend/src/lib/financial-utils.test.ts) — Test suite for period derivation
- [backend/app/routes.py](/backend/app/routes.py) — API that returns financial movements
