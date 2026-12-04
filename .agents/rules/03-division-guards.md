# Rule 3: Preserve Division-by-Zero Guards in Financial Calculations

**Priority**: High  
**Category**: Backend/Frontend Stability  
**Last Updated**: Phase 3 Implementation

## Directive

**You must NOT** remove, simplify, or refactor away the `if income > 0` guards in profit-percentage calculations. These guards prevent division-by-zero errors during zero-income months. When refactoring financial calculations, explicitly preserve or extend the guard logic.

## Background

**Risk Identified**: Both frontend and backend compute profit percentages with potential zero-income edge case. Guards exist but could be accidentally removed during refactoring, causing NaN or crashes.

**Data Reality**: Zero-income months are plausible (no transactions). Without guards, the app crashes or displays NaN percentages.

## Current Implementation

### Backend Profit Percentage Calculation

**File**: [backend/app/routes.py](/backend/app/routes.py)  
**Line**: 177
```python
profit_percent = (profit / income * 100) if income > 0 else 0
```

**Context** (lines 170-180):
```python
def _compute_kpis(movements: list[FinancialMovement]) -> dict:
    """Compute KPIs: total income, total outcome, profit, profit percentage."""
    total_income = sum(m.amount for m in movements if m.operation_type == "income")
    total_outcome = sum(m.amount for m in movements if m.operation_type == "outcome")
    profit = total_income - total_outcome
    profit_percent = (profit / income * 100) if income > 0 else 0  # Guard required
    return {
        "income": total_income,
        "outcome": total_outcome,
        "profit": profit,
        "profit_percent": profit_percent,
    }
```

### Frontend Profit Percentage Calculations

**File**: [frontend/src/lib/financial-utils.ts](/frontend/src/lib/financial-utils.ts)

**Line 56** (Global KPI computation):
```typescript
const profitPercent = totalIncome > 0 ? (profit / totalIncome) * 100 : 0;
```

**Lines 54-60** (Full context):
```typescript
export function computeKPIs(movements: FinancialMovement[]): KPIMetrics {
  const totalIncome = movements
    .filter((m) => m.operation_type === "income")
    .reduce((sum, m) => sum + m.amount, 0);
  const totalOutcome = movements
    .filter((m) => m.operation_type === "outcome")
    .reduce((sum, m) => sum + m.amount, 0);
  const profit = totalIncome - totalOutcome;
  const profitPercent = totalIncome > 0 ? (profit / totalIncome) * 100 : 0;  // Guard
  return { totalIncome, totalOutcome, profit, profitPercent };
}
```

**Line 85** (Monthly profit percentage):
```typescript
profitPercent: income > 0 ? (profit / income) * 100 : 0,
```

**Lines 76-90** (Full context):
```typescript
export function computeMonthlyData(
  movements: FinancialMovement[]
): MonthlyDataPoint[] {
  const grouped = groupByMonth(movements);
  return Array.from(grouped.entries()).map(([month, monthMovements]) => {
    const income = monthMovements
      .filter((m) => m.operation_type === "income")
      .reduce((sum, m) => sum + m.amount, 0);
    const outcome = monthMovements
      .filter((m) => m.operation_type === "outcome")
      .reduce((sum, m) => sum + m.amount, 0);
    const profit = income - outcome;
    const profitPercent = income > 0 ? (profit / income) * 100 : 0;  // Guard
    return { month, income, outcome, profit, profitPercent };
  });
}
```

## Rule Application

### Breaking Changes to Avoid

**Scenario 1: Removing the guard entirely**
- ❌ Refactored code:
  ```typescript
  const profitPercent = (profit / totalIncome) * 100;  // No guard!
  ```
- 🔴 **Impact**: When `totalIncome = 0`, result is `NaN`; dashboard displays "NaN%" instead of "0%"
- ✅ **Fix**: Keep the guard:
  ```typescript
  const profitPercent = totalIncome > 0 ? (profit / totalIncome) * 100 : 0;
  ```

**Scenario 2: Simplifying the guard logic (broken)**
- ❌ Refactored code:
  ```typescript
  const profitPercent = totalIncome ? (profit / totalIncome) * 100 : 0;  // Loose truthy check
  ```
- 🟡 **Impact**: Works for `totalIncome = 0`, but falsy check can be accidentally broken; prefer explicit `> 0`
- ✅ **Fix**: Use explicit guard:
  ```typescript
  const profitPercent = totalIncome > 0 ? (profit / totalIncome) * 100 : 0;  // Explicit
  ```

**Scenario 3: Refactoring to helper function without preserving guard**
- ❌ Refactored code:
  ```typescript
  function calculatePercentage(numerator: number, denominator: number): number {
    return (numerator / denominator) * 100;  // No guard in helper
  }
  const profitPercent = calculatePercentage(profit, totalIncome);
  ```
- 🔴 **Impact**: Helper function lacks guard; zero-income case crashes
- ✅ **Fix**: Add guard in helper:
  ```typescript
  function calculatePercentage(numerator: number, denominator: number): number {
    return denominator > 0 ? (numerator / denominator) * 100 : 0;  // Guard in helper
  }
  ```

**Scenario 4: Attempting null-coalescing shorthand**
- ❌ Refactored code:
  ```typescript
  const profitPercent = (profit / (totalIncome || 1)) * 100;  // Using || 1 as fallback
  ```
- 🔴 **Impact**: When `totalIncome = 0`, uses fallback denominator = 1, giving misleading result (profit % as if income were 1)
- ✅ **Fix**: Use explicit guard:
  ```typescript
  const profitPercent = totalIncome > 0 ? (profit / totalIncome) * 100 : 0;  // Returns 0, not misleading value
  ```

### Safe Refactoring Patterns

**Pattern 1: Extract guard into helper function (preserves logic)**
- ✅ Refactored code:
  ```typescript
  function safePercentage(numerator: number, denominator: number): number {
    return denominator > 0 ? (numerator / denominator) * 100 : 0;
  }
  const profitPercent = safePercentage(profit, totalIncome);
  ```
- 🟢 **Impact**: Guard is preserved and reusable
- **Validation**: Test with `denominator = 0` → result = 0

**Pattern 2: Extract calculation logic, keep guard at call site**
- ✅ Refactored code:
  ```typescript
  function calculateProfitPercentageNumerator(profit: number, income: number): number {
    // Helper computes only the numerator calculation
    return profit / income;
  }
  // Call site retains guard
  const profitPercent = totalIncome > 0 ? calculateProfitPercentageNumerator(profit, totalIncome) * 100 : 0;
  ```
- 🟢 **Impact**: Clear separation; guard is explicit at call site
- **Validation**: Test with `income = 0` → guard short-circuits

## Validation Method

### Manual Testing

1. **Test zero-income scenario**:
   - Fetch `/api/metrics` and filter to zero-income movements
   - Or manually construct test data: `movements = []` or all "outcome" type
   - Verify dashboard displays "0%" profit (not "NaN%", not crash)

2. **Test negative-income edge case**:
   - Construct movements where total_outcome > total_income
   - Verify negative profit displays correctly
   - Verify profit percentage is negative (correctly signed)

3. **Visual verification**:
   - Start Docker Compose: `docker compose up --build`
   - Visit http://localhost:5173
   - Check KPI cards and charts render without errors
   - Check browser console for JavaScript errors

### Automated Testing (Required)

1. **Backend test**:
   ```bash
   python -m pytest backend/tests/test_routes.py -v
   ```
   - Expected test case:
     ```python
     def test_zero_income_profit_percent():
         movements = [FinancialMovement(
             create_date=date.today(),
             amount=100,
             operation_type="outcome",
             category="Rent",
             business_type="B2B"
         )]
         kpis = _compute_kpis(movements)
         assert kpis["income"] == 0
         assert kpis["profit_percent"] == 0  # Not NaN, not crash
     ```

2. **Frontend test**:
   ```bash
   npm run test
   ```
   - Expected test case:
     ```typescript
     it('computes 0% profit with zero income', () => {
       const movements: FinancialMovement[] = [];
       const kpis = computeKPIs(movements);
       expect(kpis.profitPercent).toBe(0);
       expect(Number.isNaN(kpis.profitPercent)).toBe(false);
     });
     
     it('handles all-outcome movements (negative profit)', () => {
       const movements: FinancialMovement[] = [
         { create_date: '2026-11-01', amount: 100, operation_type: 'outcome', category: 'Rent', business_type: 'B2B' }
       ];
       const kpis = computeKPIs(movements);
       expect(kpis.income).toBe(0);
       expect(kpis.profitPercent).toBe(0);
     });
     ```

## Refactoring Checklist

Before submitting a PR that touches financial calculations:

- [ ] I have identified all division operations (/, //, etc.)
- [ ] I have preserved or added guards for all divisor-could-be-zero cases
- [ ] I have explicitly tested zero-dividend scenarios
- [ ] I have run `npm run test` and backend tests; all pass
- [ ] I have verified dashboard displays "0%" not "NaN%" for zero-income cases
- [ ] I have added test cases covering edge cases (zero income, negative profit, all outcomes)

## Related Risks

- Risk 3: Divisor Guard Preservation in Financial Calculations (phase2_findings.md)

---

**Rule Source**: phase2_findings.md, Risk 3, Rule 3  
**Enforcement**: Automated tests + code review  
**Status**: Active / Enforced by AI agents
