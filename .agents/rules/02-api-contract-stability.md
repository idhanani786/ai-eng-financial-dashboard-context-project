# Rule 2: Maintain API Contract Stability and Test Coverage

**Priority**: Critical  
**Category**: Backend/Frontend Integration  
**Last Updated**: Phase 3 Implementation

## Directive

**You must NOT** rename, remove, or change the type of existing `/api/metrics` response fields. Changes to API response structure require coordinated updates to both frontend type definitions and all usage sites. Run frontend tests after any backend route changes.

## Background

**Risk Identified**: Frontend depends on exact response structure. Changing, renaming, or removing fields breaks the app immediately. TypeScript interfaces provide compile-time safety only if kept in sync with backend changes.

**Current API Contract**: `/api/metrics` returns array of FinancialMovement objects with these required fields:
- `create_date`: string (ISO date format, e.g., "2026-11-15")
- `amount`: number (float, in currency units)
- `operation_type`: string ("income" | "outcome")
- `category`: string (e.g., "Salary", "Rent")
- `business_type`: string ("B2B" | "B2C")

## Current Implementation

### Backend Response Definition

**File**: [backend/app/routes.py](/backend/app/routes.py)  
**Lines**: 20-27 (FinancialMovement model)
```python
class FinancialMovement(BaseModel):
    create_date: date
    amount: float
    operation_type: OperationType
    category: Category
    business_type: BusinessType
```

### Frontend Type Definition

**File**: [frontend/src/lib/financial-types.ts](/frontend/src/lib/financial-types.ts)  
**Lines**: 1-23
```typescript
export type OperationType = 'income' | 'outcome'

export interface FinancialMovement {
  create_date: string // ISO date
  amount: number
  operation_type: OperationType
  category: Category
  business_type: BusinessType
}
```

### Frontend Usage Sites

**File**: [frontend/src/App.tsx](/frontend/src/App.tsx)  
**Lines**: 14-21 (fetch and type assignment)
```typescript
const data = await fetch('/api/metrics');
const movements: FinancialMovement[] = await data.json();
```

**File**: [frontend/src/lib/financial-utils.ts](/frontend/src/lib/financial-utils.ts)  
**Lines**: 24-26 (field access via operation_type)
```typescript
const totalIncome = movements
  .filter((m) => m.operation_type === "income")
  .reduce((sum, m) => sum + m.amount, 0);
```

**Lines**: 56-58 (field access via amount and income)
```typescript
profitPercent: income > 0 ? (profit / income) * 100 : 0,
```

## Rule Application

### Breaking Changes (Prohibited)

**Scenario 1: Renaming field**
- ❌ Change `operation_type` → `op_type` in backend
- 🔴 **Impact**: financial-utils.ts line 25 filter fails; `m.op_type` is undefined
- ✅ **Fix Required**:
  1. Update backend return field name (keep `operation_type`)
  2. Update [financial-types.ts](/frontend/src/lib/financial-types.ts) line 5
  3. Update [financial-utils.ts](/frontend/src/lib/financial-utils.ts) all usage sites
  4. Run tests: `npm run test`

**Scenario 2: Removing field**
- ❌ Remove `business_type` from backend response
- 🔴 **Impact**: TypeScript type mismatch; frontend expects `business_type` but response omits it
- ✅ **Fix Required**:
  1. Decide: Keep field in response or drop from frontend types?
  2. If removing: Update [financial-types.ts](/frontend/src/lib/financial-types.ts) and all usage sites
  3. Run tests: `npm run test`

**Scenario 3: Changing field type**
- ❌ Change `operation_type` from string to integer enum (1 = income, 2 = outcome)
- 🔴 **Impact**: Type mismatch in [financial-types.ts](/frontend/src/lib/financial-types.ts); frontend filter comparison fails
- ✅ **Fix Required**:
  1. Update backend to return string or integer consistently
  2. Update [financial-types.ts](/frontend/src/lib/financial-types.ts) line 1 type definition
  3. Update all filter/comparison logic in [financial-utils.ts](/frontend/src/lib/financial-utils.ts)
  4. Run tests: `npm run test`

### Non-Breaking Changes (Allowed)

**Scenario 4: Adding optional field**
- ✅ Add new optional field `memo?: string` to backend response
- 🟢 **Impact**: Frontend safely ignores unknown fields (JSON deserialization)
- ✅ **Action**: No frontend changes required (unless feature needs to use the new field)
- ✅ **Example**:
  ```python
  # Backend (add field)
  class FinancialMovement(BaseModel):
      # ... existing fields ...
      memo: str | None = None  # Optional
  ```
  Frontend continues to work; TS interface can remain unchanged or add optional field:
  ```typescript
  export interface FinancialMovement {
    // ... existing fields ...
    memo?: string; // Optional
  }
  ```

## Validation Method

### Automated Testing (Required)

After ANY change to `/api/metrics` response structure:

1. **Run frontend type check**:
   ```bash
   npm run lint  # (if TypeScript linting is configured)
   # or
   npx tsc --noEmit  # Type-check without build
   ```

2. **Run frontend tests**:
   ```bash
   npm run test
   ```
   - Tests must verify data fetching, parsing, and computation.
   - Expected test cases:
     - Fetch `/api/metrics` and deserialize to FinancialMovement[]
     - `computeKPIs()` correctly processes all required fields
     - Profit percentage calculation handles zero-income case

3. **Run backend tests** (if applicable):
   ```bash
   python -m pytest backend/tests/test_routes.py -v
   ```

4. **Manual integration test**:
   - Start Docker Compose: `docker compose up --build`
   - Visit http://localhost:5173
   - Verify dashboard loads, KPI cards display, charts render
   - Check browser console for TypeScript/runtime errors

### Documentation (Required)

Add or update code comments near the response definition:
```python
# backend/app/routes.py
@router.get("/metrics")
def get_financial_metrics() -> list[FinancialMovement]:
    """
    Returns 12 months of mock financial movements.
    
    Required fields (do not remove or rename without coordinating frontend changes):
    - create_date: ISO date string (YYYY-MM-DD)
    - amount: Float amount in currency units
    - operation_type: 'income' or 'outcome'
    - category: Transaction category string
    - business_type: 'B2B' or 'B2C'
    
    See frontend/src/lib/financial-types.ts for FinancialMovement interface.
    """
```

## Breaking Changes Checklist

Before submitting a PR that modifies `/api/metrics` response:

- [ ] I have identified all changed fields (renamed, removed, type-changed, or added)
- [ ] I have updated [financial-types.ts](/frontend/src/lib/financial-types.ts) to match backend types
- [ ] I have updated all usage sites in [financial-utils.ts](/frontend/src/lib/financial-utils.ts) and other components
- [ ] I have run `npm run test` and all tests pass
- [ ] I have tested in Docker Compose: `docker compose up --build` and dashboard loads
- [ ] I have added code comments explaining the change and its rationale
- [ ] If this is a migration, I have documented the before/after field mapping

## Coordinating Frontend/Backend Changes

If a feature requires changing the API contract:

1. **Plan the change** with before/after examples.
2. **Update backend** type definition in [routes.py](/backend/app/routes.py).
3. **Update frontend** type definition in [financial-types.ts](/frontend/src/lib/financial-types.ts).
4. **Update all usage sites** in [financial-utils.ts](/frontend/src/lib/financial-utils.ts), [App.tsx](/frontend/src/App.tsx), and other components.
5. **Run full test suite** (backend + frontend).
6. **Document the change** in commit message and code comments.

## Related Risks

- Risk 2: API Contract Stability—Response Field Changes (phase2_findings.md)

## Examples from Phase 1 Verification

**Verified API Response** (December 1, 2026):
```json
[
  {
    "create_date": "2026-11-15",
    "amount": 5000.0,
    "operation_type": "income",
    "category": "Salary",
    "business_type": "B2B"
  },
  {
    "create_date": "2026-11-01",
    "amount": 1200.0,
    "operation_type": "outcome",
    "category": "Office Rent",
    "business_type": "B2B"
  }
]
```

---

**Rule Source**: phase2_findings.md, Risk 2, Rule 2  
**Enforcement**: Automated tests + manual code review  
**Status**: Active / Enforced by AI agents
