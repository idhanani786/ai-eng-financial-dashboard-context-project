# Backend Conventions and Guidelines

**Purpose**: Documented backend conventions for consistent FastAPI/Python development. AI agents should follow these when creating or modifying routes, models, or utilities.

**Last Updated**: Phase 4 Memory Bank

---

## FastAPI Application Structure

### Directory Layout
```
backend/
├── app/
│   ├── main.py           # Application entry point, middleware setup
│   ├── routes.py         # API route definitions
│   └── models.py         # Pydantic models (if separated)
├── tests/
│   └── test_routes.py    # Test cases
├── requirements.txt      # Unpinned dependencies
└── Dockerfile
```

**Evidence**: Repository structure verified in phase2_findings.md

### Main Application Setup

**Location**: [backend/app/main.py](/backend/app/main.py)

**Pattern**:
```python
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

# Middleware: CORS explicitly configured
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],       # Allow all origins (adjust for production)
    allow_credentials=True,
    allow_methods=["*"],       # GET, POST, PUT, DELETE, etc.
    allow_headers=["*"],       # All headers
)

# Include routes
from app.routes import router
app.include_router(router)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
```

**Key Points**:
- CORS middleware is explicitly configured (not absent)
- Always use explicit middleware configuration
- Routes are organized in separate modules

**Evidence**: [main.py](/backend/app/main.py) lines 7-11

---

## API Models and Response Contracts

### Pydantic Models

**Location**: [backend/app/routes.py](/backend/app/routes.py) lines 1-30

**Core Models** (match frontend types exactly):
```python
from pydantic import BaseModel
from enum import Enum
from datetime import date

class OperationType(str, Enum):
    INCOME = "income"
    OUTCOME = "outcome"

class Category(str, Enum):
    SALARY = "Salary"
    RENT = "Rent"
    UTILITIES = "Utilities"
    # ... other categories

class BusinessType(str, Enum):
    B2B = "B2B"
    B2C = "B2C"

class FinancialMovement(BaseModel):
    create_date: date              # YYYY-MM-DD format
    amount: float                  # Currency amount
    operation_type: OperationType  # "income" | "outcome"
    category: Category             # Category enum
    business_type: BusinessType    # "B2B" | "B2C"

    class Config:
        use_enum_values = True  # Serialize as strings, not enum names
```

**Key Points**:
- **Never rename or remove fields** without coordinating frontend changes
- **Snake_case keys** in JSON responses
- **Enum values as strings** in responses (not integer codes)
- Use Pydantic for type validation and automatic OpenAPI documentation

**Evidence**: [routes.py](/backend/app/routes.py) lines 20-27

### Response Contract Example

**Health Endpoint** (Simple):
```python
@router.get("/health")
def health() -> dict[str, str]:
    """Health check endpoint. Returns static response."""
    return {"status": "ok"}
```

**Metrics Endpoint** (Array of objects):
```python
@router.get("/metrics")
def get_financial_metrics() -> list[FinancialMovement]:
    """Retrieve 12 months of financial movements.
    
    Required for frontend:
    - create_date: ISO date string
    - amount: Float amount
    - operation_type: 'income' or 'outcome'
    - category: Transaction category
    - business_type: 'B2B' or 'B2C'
    
    See frontend/src/lib/financial-types.ts for FinancialMovement interface.
    """
    return generate_mock_movements()
```

**Evidence**: [routes.py](/backend/app/routes.py) lines 213-220

---

## Route Organization

### Naming Conventions

**Private Functions**: Underscore prefix
```python
def _year_for_month(month: int, today: date) -> int:
    """Private helper: compute year for month relative to today."""
    if month < today.month:
        return today.year
    return today.year - 1

def _compute_kpis(movements: list[FinancialMovement]) -> dict:
    """Private helper: compute KPI summary."""
    # ... implementation
```

**Public Endpoints**: Descriptive names, no prefix
```python
@router.get("/health")
def health() -> dict[str, str]:
    """Public endpoint."""

@router.get("/metrics")
def get_financial_metrics() -> list[FinancialMovement]:
    """Public endpoint."""
```

**Evidence**: [routes.py](/backend/app/routes.py) line 65 (private helper), lines 213-220 (public endpoints)

### Route Patterns

**GET Endpoints**:
```python
@router.get("/health")
def health() -> dict[str, str]:
    """Get application health status."""
    return {"status": "ok"}

@router.get("/metrics")
def get_financial_metrics() -> list[FinancialMovement]:
    """Get financial movements."""
    return generate_mock_movements()

@router.get("/metrics/{month}")
def get_monthly_metrics(month: int) -> dict[str, Any]:
    """Get metrics for specific month."""
    # ... implementation
```

**Key Points**:
- Use type hints for parameters and return values
- Document with docstrings
- Path parameters are URL-based, query parameters optional

**Evidence**: [routes.py](/backend/app/routes.py)

---

## Financial Calculation Logic

### Date-Dependent Data Generation

**Location**: [backend/app/routes.py](/backend/app/routes.py) lines 60-108

**Year Determination** (Month-relative logic):
```python
def _year_for_month(month: int, today: date) -> int:
    """Determine year for a given month relative to today.
    
    DATE-DEPENDENT LOGIC:
    - If month number < today.month: return today.year (already passed)
    - If month number >= today.month: return today.year - 1 (previous year)
    
    Examples (reference date = December 1, 2026):
    - January (1) < December (12) → 2026
    - November (11) < December (12) → 2026
    - December (12) >= December (12) → 2026
    """
    if month < today.month:
        return today.year
    return today.year - 1
```

**Mock Data Generation** (with optional seed):
```python
def generate_mock_movements(seed: int | None = None) -> list[FinancialMovement]:
    """Generate date-dependent mock financial movements.
    
    ⚠️ IMPORTANT: This function is DATE-DEPENDENT.
    - Each call generates movements for a 12-month window
    - Window is relative to date.today()
    - Calling on different dates returns different data
    
    Seed parameter controls RANDOM VALUES only:
    - seed=None: Random variation per call
    - seed=42: Same random values, but dates still depend on date.today()
    
    Example:
    - December 1, 2026 → Dec 2025 - Nov 2026
    - January 15, 2027 → Jan 2026 - Dec 2026 (same seed, different date range)
    """
    if seed is not None:
        random.seed(seed)
    today = date.today()  # Reference: current system date
    movements: list[FinancialMovement] = []
    
    for month in range(1, 13):
        # Seed random generator for this month
        if seed:
            random.seed(hash(f"{seed}-{month}") % (2**31))
        
        year = _year_for_month(month, today)
        income_probability = random.uniform(0.45, 0.7)
        
        # Generate movements for this month
        # ... implementation
    
    return movements
```

**Key Points**:
- **Date-dependent**: Data varies by system date
- **Seed parameter**: Controls random values, NOT dates
- **Never cache**: Data changes when system date changes
- **Document clearly**: Developers must understand date dependency

**Evidence**: [routes.py](/backend/app/routes.py) lines 60-108

### KPI Computation with Guards

**Location**: [backend/app/routes.py](/backend/app/routes.py) line 177

**Pattern**:
```python
def _compute_kpis(movements: list[FinancialMovement]) -> dict:
    """Compute KPIs: total income, outcome, profit, profit percentage."""
    total_income = sum(m.amount for m in movements if m.operation_type == "income")
    total_outcome = sum(m.amount for m in movements if m.operation_type == "outcome")
    profit = total_income - total_outcome
    
    # GUARD: Prevent division by zero
    profit_percent = (profit / total_income * 100) if total_income > 0 else 0
    
    return {
        "income": total_income,
        "outcome": total_outcome,
        "profit": profit,
        "profit_percent": profit_percent,  # Never NaN
    }
```

**Key Points**:
- **Guard pattern**: `if denominator > 0 ? (calculation) : 0`
- **Never return NaN or Infinity**
- **Zero-income months**: Profit percent = 0 (not error)

**Evidence**: [routes.py](/backend/app/routes.py) line 177

---

## Testing

### Test Framework: pytest

**Commands**:
```bash
python -m pytest backend/tests/test_routes.py -v
python -m pytest backend/tests/test_routes.py::test_health_check -v
python -m pytest backend/tests/ --cov=app  # With coverage
```

### Test Patterns

**Location**: [backend/tests/test_routes.py](/backend/tests/test_routes.py)

**Test Structure**:
```python
from fastapi.testclient import TestClient
from app.main import app
from datetime import date

client = TestClient(app)

class TestHealthEndpoint:
    """Test /health endpoint."""
    
    def test_health_check(self):
        """Health endpoint returns 200 with status ok."""
        response = client.get("/health")
        assert response.status_code == 200
        assert response.json() == {"status": "ok"}

class TestMetricsEndpoint:
    """Test /metrics endpoint."""
    
    def test_metrics_returns_twelve_months(self):
        """Metrics endpoint returns 12 months of data."""
        response = client.get("/metrics")
        assert response.status_code == 200
        
        movements = response.json()
        assert len(movements) == 12
        assert all("create_date" in m for m in movements)
        assert all("amount" in m for m in movements)
        assert all(m["operation_type"] in ["income", "outcome"] for m in movements)
    
    def test_zero_income_profit_percent(self):
        """Profit percent is 0 when income is zero."""
        movements = [
            {
                "create_date": str(date.today()),
                "amount": 100,
                "operation_type": "outcome",
                "category": "Rent",
                "business_type": "B2B"
            }
        ]
        kpis = _compute_kpis(movements)
        assert kpis["profit_percent"] == 0  # Not NaN, not error
        assert isinstance(kpis["profit_percent"], (int, float))
```

**Key Points**:
- Use TestClient to test endpoints
- Test HTTP status codes and response structure
- Test edge cases (zero income, empty data, negative values)
- Keep tests simple and focused

**Evidence**: [backend/tests/test_routes.py](/backend/tests/test_routes.py)

---

## Dependency Management

### requirements.txt (Unpinned)

**Location**: [backend/requirements.txt](/backend/requirements.txt)

**Pattern** (versions NOT pinned):
```
fastapi
uvicorn[standard]
debugpy
pytest
pytest-cov
httpx
```

**Key Points**:
- **Unpinned versions**: Allows flexibility for bug fixes and features
- **For reproducibility**: Pin specific versions in production deployment if needed
- **Install in Docker**: `pip install -r requirements.txt` during build

**Evidence**: [requirements.txt](/backend/requirements.txt)

---

## Error Handling and Logging

### Error Responses

**Standard Pattern**:
```python
from fastapi import HTTPException, status

@router.get("/items/{item_id}")
def get_item(item_id: int):
    """Get item by ID."""
    if item_id < 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Item ID must be positive"
        )
    # ... implementation
```

### Logging

**Pattern**:
```python
import logging

logger = logging.getLogger(__name__)

@router.get("/metrics")
def get_financial_metrics():
    """Get metrics with logging."""
    logger.info("Fetching financial metrics")
    logger.debug(f"Reference date: {date.today()}")
    
    try:
        movements = generate_mock_movements()
        logger.info(f"Generated {len(movements)} movements")
        return movements
    except Exception as e:
        logger.error(f"Error generating movements: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")
```

---

## Related Documents

- [phase2_findings.md](/phase2_findings.md): Backend conventions verified
- [.agents/rules/02-api-contract-stability.md](/.agents/rules/02-api-contract-stability.md): API contract rules
- [.agents/rules/03-division-guards.md](/.agents/rules/03-division-guards.md): Guard preservation rules
- [.agents/rules/04-mock-data-time-varying.md](/.agents/rules/04-mock-data-time-varying.md): Mock data documentation

---

**Last Updated**: Phase 4 Memory Bank  
**Scope**: Backend development conventions
