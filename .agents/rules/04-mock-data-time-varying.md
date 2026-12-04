# Rule 4: Document Mock Data as Time-Varying, Not Static

**Priority**: Medium  
**Category**: Backend Documentation  
**Last Updated**: Phase 3 Implementation

## Directive

**You must** document mock data as time-varying (date-dependent) in code comments and API documentation. Never assume `/api/metrics` returns identical data across different system dates. If testing requires reproducible fixed data, pass explicit seed parameter to `generate_mock_movements()`.

## Background

**Risk Identified**: Mock data generation depends on the current date. Data returned varies by when `/api/metrics` is called, not from explicit seed parameters. If an agent assumes static mock data or caches responses, they will misunderstand the system's date-dependent behavior.

**Current State**: Data generation uses `today = date.today()` to compute month-relative years via `_year_for_month()`.

## Current Implementation

### Mock Data Generation Function

**File**: [backend/app/routes.py](/backend/app/routes.py)  
**Lines**: 93-108 (Function signature and loop)
```python
def generate_mock_movements(seed: int | None = None) -> list[FinancialMovement]:
    """Generate 12 months of mock financial movements."""
    if seed is not None:
        random.seed(seed)
    today = date.today()  # Reference date: current system date
    movements: list[FinancialMovement] = []
    for month in range(1, 13):
        # Seed random number generator for this month
        random.seed(hash(f"{seed or 0}-{month}") % (2**31)) if seed else None
        income_probability = random.uniform(0.45, 0.7)
        # ... generate movements for this month ...
```

### Year Computation Helper

**File**: [backend/app/routes.py](/backend/app/routes.py)  
**Lines**: 60-63
```python
def _year_for_month(month: int, today: date) -> int:
    """Determine year for a given month relative to today.
    
    If month has already passed this year, use current year.
    Otherwise, use previous year.
    """
    if month < today.month:
        return today.year
    return today.year - 1
```

**Examples**:
- Called on January 15, 2027: Months 1-12 map to 2026 (all months already passed in 2027)
- Called on December 1, 2026: Month 1-11 map to 2025; Month 12 maps to 2026
- Called on May 15, 2026: Months 1-4 map to 2025; Months 5-12 map to 2026

### Metrics Endpoint

**File**: [backend/app/routes.py](/backend/app/routes.py)  
**Lines**: 213-218 (Endpoint definition)
```python
@router.get("/metrics")
def get_financial_metrics() -> list[FinancialMovement]:
    """Retrieve 12 months of financial movements.
    
    Returns mock data generated for the 12-month period ending on the previous month.
    Data reflects the current system date; calls on different dates return different data.
    """
    return generate_mock_movements()
```

## Rule Application

### Documentation Requirements

**Requirement 1: Code Comment in `generate_mock_movements()`**

Add or update the docstring to explicitly explain date-dependent behavior:

```python
def generate_mock_movements(seed: int | None = None) -> list[FinancialMovement]:
    """Generate 12 months of mock financial movements.
    
    Data is DATE-DEPENDENT:
    - Uses today's system date as reference via date.today()
    - Month-year values are computed relative to today via _year_for_month()
    - Calling this function on different dates returns DIFFERENT data
    
    Example (reference date variations):
    - Called on January 15, 2027: Returns movements for Jan-Dec 2026
    - Called on December 1, 2026: Returns movements for Dec 2025 - Nov 2026
    
    Optional Seed Parameter:
    - If seed is None (default): Uses current date and random variation
    - If seed is provided: Locks random number generator to seed value
      (but date-dependent logic still applies)
    
    Note: Seed parameter does NOT freeze the reference date.
    If testing requires fixed data with fixed dates, consider:
    - Passing a mock or frozen date.today() (not currently exposed)
    - Using a fixture with precomputed expected data
    - Calling with explicit seed and documenting date assumption
    
    Args:
        seed: Optional random seed for reproducible random values.
              Note: Does not make data truly deterministic across different dates.
    
    Returns:
        List of FinancialMovement objects for 12-month period.
    """
    if seed is not None:
        random.seed(seed)
    today = date.today()  # Date-dependent reference
    # ... rest of function ...
```

**Requirement 2: Code Comment in `_year_for_month()`**

Ensure helper function documents date-conditional logic:

```python
def _year_for_month(month: int, today: date) -> int:
    """Determine year for a given month relative to today.
    
    Logic is DATE-DEPENDENT:
    - If month number < today.month: return today.year (month already passed this year)
    - If month number >= today.month: return today.year - 1 (month is in previous year)
    
    Examples (assuming reference date = December 1, 2026):
    - _year_for_month(1, date(2026, 12, 1)) -> 2025  (Jan already passed in 2026)
    - _year_for_month(11, date(2026, 12, 1)) -> 2025  (Nov already passed in 2026)
    - _year_for_month(12, date(2026, 12, 1)) -> 2026  (Dec not yet passed, use 2026)
    
    Args:
        month: Month number (1-12)
        today: Reference date for computation
    
    Returns:
        Year for the given month
    """
    if month < today.month:
        return today.year
    return today.year - 1
```

**Requirement 3: API Documentation / README Update**

Add or update README.md or API documentation to warn developers:

```markdown
### Mock Data Behavior

The `/api/metrics` endpoint returns generated mock financial data. **Data is date-dependent**:
- Each call generates a 12-month window based on the current system date
- Calling `/api/metrics` on different calendar dates returns different data
- The random values within each month are determined by the month-relative seed

**Examples**:
- December 1, 2026: Returns Dec 2025 - Nov 2026
- January 15, 2027: Returns Jan-Dec 2026

### Testing with Mock Data

**For reproducible data in tests**:
```python
# Option 1: Use seed parameter (but date still varies)
movements = generate_mock_movements(seed=42)

# Option 2: Mock the date.today() function (requires test fixture)
# (Not currently exposed in API; would require code changes)
```

**Do NOT**:
- Assume `/api/metrics` always returns the same data
- Cache responses indefinitely (data changes by date)
- Hardcode transaction dates from one test run; dates vary by reference date
```

### Breaking Changes to Avoid

**Scenario 1: Assuming static data across dates**
- ❌ Incorrect code:
  ```python
  # Backend caching (WRONG - data changes by date)
  @cache.cached(timeout=86400)  # Cache for 24 hours
  def get_financial_metrics() -> list[FinancialMovement]:
      return generate_mock_movements()
  ```
- 🔴 **Impact**: Data becomes stale; dashboard shows yesterday's date range even on new day
- ✅ **Fix**: Remove caching for mock data, or document that data is date-dependent and cache is intentional

**Scenario 2: Hardcoding dates in tests**
- ❌ Incorrect test:
  ```python
  def test_metrics_endpoint():
      movements = client.get("/metrics").json()
      assert movements[0]["create_date"] == "2026-11-15"  # Hardcoded date
  ```
- 🔴 **Impact**: Test fails when run on different system date (reference date shifts)
- ✅ **Fix**: Use relative assertions or mock the reference date:
  ```python
  def test_metrics_endpoint():
      movements = client.get("/metrics").json()
      assert len(movements) == 12  # Always 12 months
      assert all(m["create_date"] is not None for m in movements)  # Non-null dates
      # Do not hardcode specific dates
  ```

**Scenario 3: Trusting seed parameter for full reproducibility**
- ❌ Incorrect code:
  ```python
  # Assumption: seed=42 always produces same data
  def compare_metrics():
      data1 = generate_mock_movements(seed=42)
      # ... later, on different date ...
      data2 = generate_mock_movements(seed=42)
      assert data1 == data2  # FAILS if dates differ
  ```
- 🔴 **Impact**: Seed locks random values, but `today = date.today()` still varies; dates differ between calls
- ✅ **Fix**: Document seed as random-value reproducibility only:
  ```python
  def test_seed_reproducibility():
      # Seed locks random values WITHIN a date reference, but dates are still date-dependent
      data1 = generate_mock_movements(seed=42)
      data2 = generate_mock_movements(seed=42)
      # On same date: dates match, random amounts match
      assert data1 == data2  # Passes (same date, same seed)
      
      # But call on different date:
      # dates will differ because _year_for_month() uses today's date
  ```

## Validation Method

### Documentation Validation

1. **Code comments exist**: Search for date-dependent warnings in:
   - [backend/app/routes.py](/backend/app/routes.py) `generate_mock_movements()` docstring
   - [backend/app/routes.py](/backend/app/routes.py) `_year_for_month()` docstring
   - Metrics endpoint docstring

2. **README / API docs updated**: Verify date-dependent behavior documented in [README.md](/README.md) or API documentation

3. **Example calls documented**: Code comments or docs include example date ranges

### Runtime Validation

1. **Call `/api/metrics` on different system dates** and verify month ranges differ
   ```bash
   # Day 1: December 1, 2026
   curl http://localhost:8000/api/metrics | jq '.[] | .create_date' | head -1
   # Expected: 2025-12-xx (December 2025, start of range)
   
   # Day 2: January 15, 2027 (after system clock advances)
   curl http://localhost:8000/api/metrics | jq '.[] | .create_date' | head -1
   # Expected: 2026-01-xx (January 2026, different start)
   ```

2. **Seed parameter repeats random values**:
   ```bash
   # Call 1
   curl "http://localhost:8000/api/metrics?seed=42" > data1.json
   
   # Call 2 (same date)
   curl "http://localhost:8000/api/metrics?seed=42" > data2.json
   
   # Compare: amounts should match, but dates could differ if reference date changes
   diff data1.json data2.json
   ```

## Related Risks

- Risk 4: Mock Data Generation Remains Date-Relative, Not Truly Deterministic (phase2_findings.md)

## Examples

**Example 1: Correct documentation**
```python
def generate_mock_movements(seed: int | None = None) -> list[FinancialMovement]:
    """Generate date-dependent mock financial movements.
    
    ⚠️ IMPORTANT: This function is DATE-DEPENDENT.
    - Each call generates movements for a 12-month window ending on the previous month
    - The window is computed relative to date.today()
    - Calling on different system dates returns different date ranges
    
    Seed parameter controls RANDOM VALUES only, not dates:
    - seed=None: Random variation per call
    - seed=42: Same random amounts, but dates still depend on date.today()
    
    Example:
    - December 1, 2026 → Dec 2025 - Nov 2026
    - January 15, 2027 → Jan 2026 - Dec 2026 (same seed, but different date range)
    """
```

**Example 2: Correct testing**
```python
def test_metrics_twelve_months():
    movements = generate_mock_movements()
    # Group by month and verify 12 unique months
    months = set((m.create_date.year, m.create_date.month) for m in movements)
    assert len(months) == 12, "Should have exactly 12 months"
    
def test_seed_reproducibility_same_date():
    # On the same system date, seed produces same data
    data1 = generate_mock_movements(seed=42)
    data2 = generate_mock_movements(seed=42)
    assert data1 == data2, "Same seed, same date → same data"
```

---

**Rule Source**: phase2_findings.md, Risk 4, Rule 4  
**Enforcement**: Code review + documentation verification  
**Status**: Active / Enforced by AI agents
