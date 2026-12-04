# Rule 6: Document Debugger Limitations and Provide Workarounds

**Priority**: Low  
**Category**: Development/DevOps  
**Last Updated**: Phase 3 Implementation

## Directive

**You must NOT** attempt to suppress the frozen-modules debugger warning in Docker configuration. It is a nonfatal Python warning that does not prevent startup. Document the limitation and provide alternative debugging strategies (logging, print statements, profiling) for developers who need reliable breakpoint functionality.

## Background

**Risk Identified**: Docker startup logs show frozen-modules warning during initialization. While startup succeeds and application functions normally, breakpoints may not trigger reliably in certain code regions, potentially wasting debugging time.

**Verification** (Phase 1, December 1, 2026):
- Warning observed: "It seems that frozen modules are being used, which may make the debugger miss breakpoints."
- Both services (frontend and backend) started successfully after warning.
- Dashboard loaded at http://localhost:5173
- `/health` endpoint responded with `{"status": "ok"}`
- No application functionality affected

## Current Implementation

### Debugger Warning Source

The warning originates from Python's debugger (debugpy) initialization during container startup.

**Docker Compose Configuration**:
- [docker-compose.yml](/docker-compose.yml) exposes debugger on port 5678
- Backend service starts with debugpy enabled
- Warning is emitted during initialization but does not block startup

**Example Docker Log**:
```
backend  | Debugger warning: It seems that frozen modules are being used, which may make the debugger miss breakpoints. This is typically caused by the use of PyInstaller or similar tools to create a standalone Python interpreter. If you are using PyInstaller to create a standalone interpreter, please set the value of the `--debug` flag of `--onefile` to `True` to disable module freezing. For more information, see https://github.com/microsoft/debugpy/issues/581
backend  | INFO:     Uvicorn running on http://0.0.0.0:8000 (Press CTRL+C to quit)
```

**Root Cause**: Python standard library in Docker container may include frozen modules; debugpy cannot inject code into these modules.

## Rule Application

### Breaking Changes to Avoid

**Scenario 1: Attempting to suppress warning in Dockerfile**
- ❌ Incorrect code (Dockerfile or docker-compose.yml):
  ```dockerfile
  # Backend Dockerfile
  RUN pip install debugpy
  
  # Try to suppress warning (DOES NOT WORK)
  ENV PYTHONHASHSEED=random
  ENV PYTHONUNBUFFERED=1
  
  # Or attempt to use --debug flag (not applicable to Python in Docker)
  RUN python --debug ...  # Does not exist for running Python directly
  ```
- 🔴 **Impact**: Warning persists because it's not a configuration issue; it's a Python runtime characteristic
- ✅ **Fix**: Document as known limitation; do not spend effort suppressing

**Scenario 2: Disabling debugger entirely to remove warning**
- ❌ Incorrect code (docker-compose.yml):
  ```yaml
  backend:
    command: uvicorn app.main:app --host 0.0.0.0 --port 8000
    # Removed debugpy configuration to suppress warning
  ```
- 🔴 **Impact**: Debugger is unavailable for developers who need it; merely avoiding the warning
- ✅ **Fix**: Keep debugger enabled; warn developers about breakpoint limitations instead

**Scenario 3: Creating custom Python interpreter to avoid frozen modules**
- ❌ Incorrect code (Dockerfile):
  ```dockerfile
  # Attempt to build custom Python from source (over-engineering)
  RUN apt-get install -y python3-dev && python3 -m pip install --no-cache-dir -r requirements.txt
  ```
- 🔴 **Impact**: Adds build complexity; warning still appears; no benefit
- ✅ **Fix**: Accept the limitation; document workarounds

## Validation Method

### Startup Verification

1. **Start Docker Compose and confirm startup succeeds**:
   ```bash
   docker compose up --build
   # Look for: "INFO:     Uvicorn running on http://0.0.0.0:8000"
   # Warning about frozen modules is OK; startup is not blocked
   ```

2. **Verify services are running**:
   ```bash
   curl http://localhost:8000/health
   # Should return: {"status":"ok"}
   
   curl http://localhost:5173
   # Should return dashboard HTML (or redirect)
   ```

3. **Confirm warning does NOT prevent startup**:
   - After warning appears, Uvicorn should start immediately after
   - Frontend should be accessible at http://localhost:5173
   - No repeated warnings or errors should follow

### Breakpoint Testing

1. **Attempt to set breakpoint in backend code**:
   ```python
   # backend/app/routes.py
   @router.get("/health")
   def health():
       import pdb; pdb.set_trace()  # Set breakpoint
       return {"status": "ok"}
   ```
   - Run `docker compose up`
   - Visit http://localhost:8000/health
   - Debugger may or may not break; behavior is unreliable with frozen modules

2. **Document behavior** (for developers):
   - If breakpoint works: Great! Use it, but understand it may not work in other code regions.
   - If breakpoint doesn't work: Use alternative debugging methods (see workarounds below).

## Alternative Debugging Strategies

Document these workarounds in development guide for developers who need debugging:

### Workaround 1: Logging

**Recommended for most cases**:
```python
# backend/app/routes.py
import logging

logger = logging.getLogger(__name__)

@router.get("/metrics")
def get_financial_metrics() -> list[FinancialMovement]:
    """Retrieve financial movements."""
    logger.debug(f"Generating movements for {date.today()}")
    movements = generate_mock_movements()
    logger.debug(f"Generated {len(movements)} movements")
    for movement in movements:
        logger.debug(f"  Movement: {movement.create_date}, {movement.amount}, {movement.operation_type}")
    return movements
```

**Activate logging**:
```bash
# Set logging level in docker-compose.yml or environment
export LOG_LEVEL=DEBUG
docker compose up
```

### Workaround 2: Print Statements

**Quick debugging**:
```python
# backend/app/routes.py
@router.get("/metrics")
def get_financial_metrics() -> list[FinancialMovement]:
    """Retrieve financial movements."""
    print(f"DEBUG: Generating movements for {date.today()}")
    movements = generate_mock_movements()
    print(f"DEBUG: Generated {len(movements)} movements")
    return movements
```

**View output**:
```bash
docker compose up
# Print statements appear in Docker logs
docker compose logs backend -f  # Follow backend logs
```

### Workaround 3: Profiling Tools

**For performance debugging** (using Pylance profiling or similar):
- Use external profiling tools (not covered here)
- Analyze CPU/memory usage without breakpoints

### Workaround 4: Dedicated Test Script

**For isolated debugging**:
```python
# backend/debug_movements.py (standalone script, not in app)
from app.routes import generate_mock_movements
from datetime import date

movements = generate_mock_movements(seed=42)
print(f"Generated {len(movements)} movements for reference date {date.today()}")

for movement in movements:
    print(f"  {movement.create_date}: {movement.operation_type} ${movement.amount}")
```

**Run directly**:
```bash
cd backend
python debug_movements.py
# Easier to debug; can set breakpoints in IDE without frozen modules issue
```

## Documentation Requirements

Add or update [README.md](/README.md) or create [DEVELOPMENT.md](/DEVELOPMENT.md):

```markdown
## Debugging

### Debugger Warning
You may see this warning during `docker compose up`:
```
Debugger warning: It seems that frozen modules are being used, which may make the debugger miss breakpoints...
```

This is a **known, nonfatal issue** related to Python in Docker. The application functions normally. Breakpoints may not work reliably in all code regions.

### Debugging Strategies

**For most cases: Use logging**
```python
import logging
logger = logging.getLogger(__name__)
logger.debug(f"Value: {variable}")
```

**For quick debugging: Use print statements**
```python
print(f"DEBUG: {variable}")  # Visible in `docker compose logs`
```

**To run standalone code (for easier breakpoint debugging)**:
```bash
cd backend
python debug_movements.py
# Can use IDE debugger here without frozen modules issue
```

### Verifying Debugger Port

If you need to use the debugger:
1. Backend debugger is exposed on port 5678
2. Configure your IDE (VS Code, PyCharm, etc.) to connect to `localhost:5678`
3. Set breakpoints; connection may work in unfrozen modules
4. If breakpoints don't trigger, fall back to logging (recommended)

```

## Breaking Changes to Avoid

- ❌ **Do NOT**: Remove debugger configuration to suppress warning
- ❌ **Do NOT**: Spend development effort trying to fix this in Docker config
- ❌ **Do NOT**: Document this as a "bug" to fix; it's a known Python limitation
- ✅ **DO**: Document as known limitation with workarounds
- ✅ **DO**: Recommend logging as primary debugging method

## Status and Future

**Current State**: 
- Warning appears but is nonfatal
- Application functions normally
- Breakpoints are unreliable (but sometimes work)

**Future Improvements** (out of scope for now):
- Use Python 3.11+ with improvements to debugger support
- Migrate to alternative debugging tools (e.g., remote logging service)
- Create standalone test harness for debugging without frozen modules

## Related Risks

- Risk 6: Debugger Warning Does Not Prevent Startup but May Affect Breakpoints (phase2_findings.md)

---

**Rule Source**: phase2_findings.md, Risk 6, Rule 6  
**Enforcement**: Documentation only; no code changes required  
**Status**: Active / Acknowledged by AI agents
