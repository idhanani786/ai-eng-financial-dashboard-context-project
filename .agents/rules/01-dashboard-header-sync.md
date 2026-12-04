# Rule 1: Synchronize Dashboard Header with Data Generation Logic

**Priority**: Medium  
**Category**: Frontend/Data Consistency  
**Last Updated**: Phase 3 Implementation

## Directive

When modifying financial data generation logic or time-window behavior, **you must** update the dashboard header to reflect the actual reporting period.

## Background

**Risk Identified**: Dashboard header states "2024 - Full Year" (hardcoded), but `/api/metrics` returns data for a 12-month window ending on the current month-1. This creates user confusion if data generation logic changes.

**Verification Date**: Phase 1 (December 1, 2026) confirmed data span: December 2025 through November 2026.

## Current Implementation

- **File**: [frontend/src/App.tsx](/frontend/src/App.tsx)
- **Line**: 48
- **Code**:
  ```typescript
  <DashboardHeader period="2024 - Full Year" />
  ```

- **File**: [backend/app/routes.py](/backend/app/routes.py)
- **Lines**: 60-63
- **Code** (Year determination logic):
  ```python
  def _year_for_month(month: int, today: date) -> int:
      if month < today.month:
          return today.year
      return today.year - 1
  ```

## Rule Application

### When This Rule Applies

1. **Data generation time-window changes**: If `generate_mock_movements()` is modified to return a different month range, different reference date logic, or different data span.
2. **Backend date handling changes**: If `_year_for_month()` logic or the reference date source changes.
3. **Frontend data computation changes**: If `computeMonthlyData()` or related time-span logic is modified.

### What Must Happen

1. **Identify the actual reporting period** from the modified data generation logic.
   - Example: If `generate_mock_movements()` now generates 24 months instead of 12, the period changes.

2. **Update [frontend/src/App.tsx](/frontend/src/App.tsx) line 48** to reflect the new period.
   - **Option A** (Static Header): Change period string to match actual data span.
     ```typescript
     // If new logic generates Dec 2024 - Nov 2026:
     <DashboardHeader period="2024-2025 - Two Years" />
     ```
   - **Option B** (Dynamic Header): Derive period from actual `/api/metrics` response.
     ```typescript
     // Parse movements and compute min/max dates
     const period = derivePeriodFromMovements(movements);
     <DashboardHeader period={period} />
     ```

3. **Document the period clearly** in code comments near the header component and data generation logic.

4. **Run frontend tests** to verify header renders without errors:
   ```bash
   npm run test
   ```

## Validation Method

- **Manual**: Compare dashboard header text against actual transaction dates returned by `/api/metrics`.
  - Fetch `/api/metrics` and check `create_date` min/max values.
  - Verify header period matches or clearly explains the displayed range.

- **Automated** (Future): Add test case verifying header matches actual data span.
  ```typescript
  // Pseudo-test (not yet implemented)
  it('dashboard header matches data period', async () => {
    const movements = await fetchMetrics();
    const minDate = min(movements.map(m => m.create_date));
    const maxDate = max(movements.map(m => m.create_date));
    expect(dashboardHeader).toContain(`${minDate.year} - ${maxDate.year}`);
  });
  ```

## Breaking Changes to Avoid

- ❌ **Do NOT**: Change data generation logic without updating the header.
- ❌ **Do NOT**: Assume header is a "just display" label; it communicates data scope to users.
- ❌ **Do NOT**: Hardcode year values in multiple places (header + data generation); keep single source of truth.

## Related Risks

- Risk 1: Hardcoded Dashboard Header vs. Actual Data (phase2_findings.md)
- Risk 4: Mock Data Generation Remains Date-Relative (phase2_findings.md)

## Examples

**Scenario 1: Extending data to 24 months**
- Current: 12-month window (Dec 2025 - Nov 2026)
- New requirement: 24-month window (Dec 2024 - Nov 2026)
- Action: Update header to "2024-2025 - Two Years" or derive dynamically

**Scenario 2: Changing reference date from today() to a fixed date**
- Current: `today = date.today()` (data always relative to current date)
- New requirement: Reference date = December 1, 2026 (fixed for demo)
- Action: Update header to "2026 - Full Year" if reference date becomes fixed, or document date-dependent behavior

---

**Rule Source**: phase2_findings.md, Risk 1, Rule 1  
**Enforcement**: Manual code review; automated test case in future  
**Status**: Active / Enforced by AI agents
