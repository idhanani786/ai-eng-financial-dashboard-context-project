# Memory Bank Index

**Purpose**: Persistent documentation of repository conventions, risks, rules, and AI agent guidelines. This memory bank is designed to be reviewed by all agents before working on the repository.

**Last Updated**: Phase 4 Implementation (December 2026)

---

## Core Documentation

- **[Product Overview](./product.md)** — Product vision, features, users, scope, and success metrics
- **[Technology Stack](./stack.md)** — Dependencies, versions, architecture, startup commands, and verification
- **[Project Status](./status.md)** — Completed work, known issues, test results, and roadmap

---

## Quick Reference

### Critical Rule (Highest Priority)
- **API Contract Stability** ([02-api-contract-stability.md](../agents/rules/02-api-contract-stability.md))
  - Never rename, remove, or change types of `/api/metrics` response fields without coordinating frontend changes
  - Must run tests after any backend route modification
  - Requires updates to [financial-types.ts](/frontend/src/lib/financial-types.ts) and usage sites

### High Priority Rules
- **Division-by-Zero Guards** ([03-division-guards.md](../agents/rules/03-division-guards.md))
  - Preserve `if income > 0` guards in profit-percentage calculations
  - Prevents NaN display and crashes with zero-income scenarios
  
- **Environment Variable Overrides** ([05-environment-variable-overrides.md](../agents/rules/05-environment-variable-overrides.md))
  - Use `VITE_API_BASE_URL` for backend URL configuration
  - Required for non-Docker deployments (standalone, cloud, Kubernetes)

### Medium Priority Rules
- **Dashboard Header Sync** ([01-dashboard-header-sync.md](../agents/rules/01-dashboard-header-sync.md))
  - Update dashboard header when data generation logic changes
  
- **Mock Data Documentation** ([04-mock-data-time-varying.md](../agents/rules/04-mock-data-time-varying.md))
  - Document mock data as date-dependent (not static)
  - Do not cache assuming static response

### Low Priority Rules
- **Debugger Limitations** ([06-debugger-limitations.md](../agents/rules/06-debugger-limitations.md))
  - Document frozen-modules warning as nonfatal
  - Provide logging/print-statement workarounds for debugging

---

## Repository Conventions

### Frontend
- **Framework**: React functional components with TypeScript
- **Styling**: Tailwind CSS with custom CSS properties for financial badges
- **Testing**: vitest (`npm run test`, `npm run test:watch`, `npm run test:coverage`)
- **Build**: Vite (`npm run build`)
- **Dev Proxy**: `/api/*` → `http://backend:8000` (Docker Compose only)
- **Components**: Organized by feature in `frontend/src/components/dashboard/`
- **Types**: String literal unions (e.g., `'income' | 'outcome'`), PascalCase interfaces
- **Naming**: camelCase for functions, PascalCase for types/interfaces

### Backend
- **Framework**: FastAPI with Python 3.x
- **Testing**: pytest (`python -m pytest backend/tests/test_routes.py -v`)
- **Dependencies**: Unpinned in requirements.txt (fastapi, uvicorn, debugpy, pytest, etc.)
- **Routes**: Organized in separate modules
- **Helpers**: Private functions prefixed with underscore (Python convention)
- **Middleware**: CORS explicitly configured in main.py
- **API Responses**: snake_case keys, consistent FinancialMovement structure

### DevOps
- **Orchestration**: Docker Compose (frontend on 5173, backend on 8000, debugger on 5678)
- **Environment**: .env files excluded from git; .env.example preserved
- **Frontend Config**: VITE_API_BASE_URL environment variable for backend URL override

---

## Existing Conventions (Verified in Phase 2)

### 1. Frontend Component Organization
**Evidence**: [App.tsx](/frontend/src/App.tsx), [KPICard.tsx](/frontend/src/components/KPICard.tsx)
- Functional components with TypeScript
- Reusable UI components (KPICard, charts, dashboard header)
- Data fetched at mount via `useEffect`
- Monthly summaries computed via `computeMonthlyData()`

### 2. TypeScript Types and Naming
**Evidence**: [financial-types.ts](/frontend/src/lib/financial-types.ts), [financial-utils.ts](/frontend/src/lib/financial-utils.ts)
- String literal unions: `type OperationType = 'income' | 'outcome'`
- Helper functions camelCase: `computeKPIs()`, `computeMonthlyData()`, `fetchFinancialData()`
- Interfaces PascalCase: `FinancialMovement`, `KPIMetrics`, `MonthlyDataPoint`

### 3. Backend FastAPI Structure
**Evidence**: [main.py](/backend/app/main.py), [routes.py](/backend/app/routes.py)
- Explicit CORS middleware configuration (lines 7-11 in main.py)
- Routes organized by feature
- Private helpers with underscore prefix: `_year_for_month()`, `_compute_kpis()`

### 4. API Response Contracts
**Evidence**: [routes.py](/backend/app/routes.py) lines 20-27
```python
class FinancialMovement(BaseModel):
    create_date: date
    amount: float
    operation_type: OperationType  # 'income' | 'outcome'
    category: Category
    business_type: BusinessType  # 'B2B' | 'B2C'
```
- Returned as JSON array from `/api/metrics`
- Status endpoint returns simple dict: `{"status": "ok"}`
- All keys use snake_case

### 5. Financial Calculations
**Evidence**: [routes.py](/backend/app/routes.py) line 177, [financial-utils.ts](/frontend/src/lib/financial-utils.ts) lines 56, 85
- Month-relative year computation: `_year_for_month(month, today)`
- Division-by-zero guards: `if income > 0 ? ... : 0`
- Income, outcome, profit computed from FinancialMovement arrays

### 6. Styling and UI
**Evidence**: [index.css](/frontend/src/index.css), dashboard components
- Tailwind CSS utility-based styling
- CSS custom properties for financial badge colors
- Dark mode via media queries
- Dashboard components in `frontend/src/components/dashboard/`

### 7. Testing Patterns
**Evidence**: [package.json](/frontend/package.json), [backend/tests/test_routes.py](/backend/tests/test_routes.py)
- **Frontend**: vitest with `npm run test`, `npm run test:watch`, `npm run test:coverage`
- **Backend**: pytest with test functions prefixed `test_`

### 8. Docker and Environment Variables
**Evidence**: [docker-compose.yml](/docker-compose.yml), [vite.config.ts](/frontend/vite.config.ts), [.env.example](/frontend/.env.example)
- Docker Compose orchestrates frontend (5173) and backend (8000), debugger (5678)
- Frontend `VITE_API_BASE_URL` environment variable for backend URL override
- Vite proxy: `/api` → `http://backend:8000` (Docker Compose service discovery)
- .gitignore excludes `.env*` but preserves `.env.example`

### 9. Dependency Management
**Evidence**: [package.json](/frontend/package.json), [package-lock.json](/frontend/package-lock.json), [requirements.txt](/backend/requirements.txt)
- **Frontend**: npm with package-lock.json (locked versions; use `npm ci` for reproducibility)
- **Backend**: Python with unpinned requirements.txt

---

## Concrete Risks (Verified in Phase 2)

| Risk | Priority | Impact | Mitigation |
|------|----------|--------|-----------|
| Hardcoded Dashboard Header vs. Actual Data | Medium | User confusion if data generation changes | Rule 1: Synchronize header with data logic |
| API Contract Stability | **CRITICAL** | Frontend immediately breaks if response structure changes | Rule 2: Maintain contract; run tests after changes |
| Divisor Guard Removal | High | NaN display, app crashes with zero-income | Rule 3: Preserve guards; test edge cases |
| Date-Relative Mock Data | Medium | Developers assume static data; caching breaks it | Rule 4: Document as time-varying |
| Hardcoded Proxy URL | High | Standalone/cloud deployments fail | Rule 5: Use environment variables |
| Frozen-Modules Debugger Warning | Low | Breakpoints unreliable; debugging difficult | Rule 6: Document as nonfatal; use logging |

---

## AI Agent Guidelines

### Before Starting Work

1. **Review applicable rules** (see Quick Reference above)
2. **Check AGENTS.md** in repository root for project-specific guidance
3. **Review phase2_findings.md** for verified conventions and risks
4. **Review .agents/rules/README.md** for rule categories and usage

### Critical Paths to Avoid

- ❌ **API Contract Changes**: Never rename/remove response fields without coordinating frontend
- ❌ **Removing Guards**: Never remove division-by-zero or other safety checks without understanding impact
- ❌ **Hardcoding URLs**: Never hardcode backend URLs; use environment variables
- ❌ **Caching Mock Data**: Never cache assuming static data; it's date-dependent

### Validation Before Submitting Code

- [ ] Run applicable tests: `npm run test` and/or `python -m pytest backend/tests/ -v`
- [ ] Check Docker Compose startup: `docker compose up --build`
- [ ] Verify no console errors in browser DevTools
- [ ] Confirm all relevant rules are followed (see checklists in .agents/rules/)
- [ ] Add code comments explaining changes, especially for financial calculations or API changes

### Documentation Requirements

When creating/modifying rules or conventions:
- Provide exact file paths and line numbers
- Include code excerpts as evidence
- Explain why the rule matters
- Include validation methods
- Provide examples of breaking vs. safe changes

---

## Project Metadata

**Repository**: idhanani786/ai-eng-financial-dashboard-context-project  
**Status**: Phase 4 (Memory Bank Creation)  
**Last Verification**: December 1, 2026 (Phase 1) and Phase 2 source code inspection

**Key Documents**:
- [verification.md](/verification.md) - Phase 1 runtime verification
- [phase2_findings.md](/phase2_findings.md) - Phase 2 conventions and risks
- [.agents/rules/](/agents/rules/) - Phase 3 actionable rules
- [AGENTS.md](/AGENTS.md) - Project-level agent guidance

---

## Usage in This Session

**How to use this memory bank**:
1. Review this index for quick reference
2. Navigate to specific documents for detailed information
3. Use as checklist before code changes
4. Reference in commit messages when applicable

**For future sessions**:
- This memory persists across sessions
- Review before starting work (see "Before Starting Work" section above)
- Update if conventions or risks change
- Add new rules as project evolves

---

**Memory Bank Created**: Phase 4 Implementation  
**Purpose**: Persistent agent guidance and project conventions  
**Scope**: This repository only
