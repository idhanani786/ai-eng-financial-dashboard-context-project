# Product Overview

**Product Name**: Financial Metrics Dashboard
**Repository**: idhanani786/ai-eng-financial-dashboard-context-project
**Last Updated**: Phase 4 Memory Bank (December 4, 2026)

---

## Purpose and Vision

A full-stack web application providing executive-level financial monitoring with real-time insights into business cash flow, expense management, and profitability.

**Primary Users**:
- Business executives and financial managers
- Operations teams requiring expense visibility
- Developers maintaining the dashboard

---

## Core Features

### 1. Financial KPI Cards (4 Metrics)
- **Total Income**: Aggregated income transactions
- **Total Outcome**: Aggregated expense transactions
- **Total Profit**: Income minus outcome
- **Profit Margin**: Profit divided by income as percentage (safely guarded against zero income)

**Implementation**: [App.tsx](/frontend/src/App.tsx) lines 60-62

### 2. Income & Outcome Chart
- Monthly stacked bar chart showing income vs. expense trends
- Facilitates cash flow analysis and spending pattern identification

**Implementation**: [IncomeOutcomeChart.tsx](/frontend/src/components/dashboard/income-outcome-chart.tsx)

### 3. Profit Percentage Chart
- Monthly line chart showing profit margin trends
- Identifies periods of profitability and margin compression

**Implementation**: [ProfitPercentChart.tsx](/frontend/src/components/dashboard/profit-percent-chart.tsx)

### 4. Dynamic Reporting Period
- Displays actual date range of financial movements (not hardcoded)
- Automatically updates as data changes
- Uses timezone-safe calendar dates

**Implementation**: [DashboardHeader.tsx](/frontend/src/components/dashboard/dashboard-header.tsx) with `deriveReportingPeriod()` logic
**Evidence**: Verified December 4, 2026 — displays "Dec 2025 – Nov 2026" for 12-month dataset

### 5. API Documentation
- Swagger UI at `/docs` for exploring available endpoints
- Nine endpoints for financial metrics, categorization, and analysis

---

## User Workflows

### Primary Workflow: Dashboard Monitoring
1. User navigates to dashboard (localhost:5173)
2. Dashboard loads financial data from backend
3. KPI cards display current totals
4. Charts show monthly trends
5. Reporting period indicates data span

**Success Criteria**:
- KPI cards render correctly
- Both charts display without errors
- Reporting period matches actual data dates
- Loading states show during fetch

### Secondary Workflow: Detailed Analysis
1. User reviews Swagger UI (/docs) for available endpoints
2. User queries specific metrics via API endpoints
3. User integrates data into external tools (BI, spreadsheets, etc.)

---

## Data Model

### Financial Movements
Core data entity representing all financial transactions:
```typescript
interface FinancialMovement {
  create_date: string        // ISO date (YYYY-MM-DD)
  amount: number             // Currency amount (positive)
  operation_type: 'income' | 'outcome'  // Transaction type
  category: string           // Category (Salary, Rent, etc.)
  business_type: 'B2B' | 'B2C'          // Business classification
}
```

**Data Generation**:
- Deterministic mock data with seed=42
- 12 months of data (previous 12 months from current date)
- Random dates within each month
- Varies daily based on current date (see Rule 04: Mock Data Time-Varying)

**Evidence**: [backend/app/routes.py](/backend/app/routes.py) lines 71-89, [financial-types.ts](/frontend/src/lib/financial-types.ts)

### Aggregated Metrics
Computed from financial movements:
```typescript
interface KPIMetrics {
  totalIncome: number    // Sum of income transactions
  totalOutcome: number   // Sum of outcome transactions
  totalProfit: number    // Income - outcome
  profitMargin: number   // (Income - outcome) / income, or 0 if income is 0
}
```

**Implementation**: [financial-utils.ts](/frontend/src/lib/financial-utils.ts) `computeKPIs()` function

---

## Scope: What is Included

✅ **In Scope**:
- Financial KPI calculations
- Monthly trend charts
- API documentation
- Docker containerization
- Mock data generation
- Dashboard header with dynamic reporting period
- Division-by-zero guards in profit calculations
- Testing framework (frontend and backend)
- Multi-year data support

## Scope: What is Excluded

❌ **Out of Scope**:
- Multi-user authentication
- Real database (uses mock data)
- Advanced analytics (ML, forecasting)
- Mobile app
- Export/reporting features
- Real-time push notifications
- Multi-currency support

---

## Deployment Architecture

### Development Deployment
- **Command**: `docker compose up --build`
- **Deployment Time**: ~2–3 minutes (first build)
- **Frontend Access**: localhost:5173
- **Backend Access**: localhost:8000
- **API Docs**: localhost:8000/docs
- **Debugger**: localhost:5678 (Python debugger attached)

### Production Deployment (Not Implemented)
Would require:
- Environment variable configuration (`VITE_API_BASE_URL` for backend override)
- Reverse proxy setup (nginx/Apache)
- SSL/TLS certificates
- Backend database integration
- Authentication middleware
- CI/CD pipeline

---

## Technical Constraints and Known Limitations

### 1. Mock Data is Date-Dependent
**Limitation**: Data is deterministically generated based on the current system date using a fixed seed
**Impact**: Developers cannot cache assuming static responses; amounts may differ on different dates
**Rule**: 04-mock-data-time-varying.md (see AGENTS.md for details)
**Workaround**: Document this in API responses; update test fixtures based on expected dates

### 2. Debugger Frozen-Modules Warning
**Limitation**: Python debugger emits warning about frozen modules (nonfatal)
**Impact**: Breakpoints may be unreliable
**Rule**: 06-debugger-limitations.md
**Workaround**: Use print statements and logging as alternative debugging methods

### 3. Frontend Vite Proxy Limited to Docker Compose
**Limitation**: `/api` proxy configured in vite.config.ts only works in Docker network
**Impact**: Local dev requires manual backend URL or environment variable
**Rule**: 05-environment-variable-overrides.md
**Workaround**: Set `VITE_API_BASE_URL` environment variable for standalone deployments

### 4. No API Failure Handling Implemented
**Limitation**: API fetch does not gracefully handle backend timeouts or errors
**Impact**: Dashboard shows "No transactions" for failed requests (may be confused with zero income)
**Workaround**: Check browser console and backend logs for errors; ensure backend is running

---

## Success Metrics

**Manual Dashboard Verification (December 4, 2026)**:
- ✅ Dashboard displays correctly
- ✅ Reporting period: "Dec 2025 – Nov 2026" (accurate)
- ✅ KPI Cards render: Income $1,258,147, Outcome $762,132, Profit $496,015, Margin 39.4%
- ✅ Both line charts render

**Automated Test Results**:
- ✅ 24 frontend tests pass
- ✅ 15 backend tests pass
- ✅ Build succeeds (0 TypeScript errors)

---

## Related Documentation

- [Technology Stack](./stack.md) — Detailed dependencies, versions, and architecture
- [Project Status](./status.md) — Current phase, completed work, known issues
- [Frontend Conventions](./FRONTEND-CONVENTIONS.md) — React/TypeScript guidelines
- [Backend Conventions](./BACKEND-CONVENTIONS.md) — FastAPI/Python guidelines
- [DevOps Conventions](./DEVOPS-CONVENTIONS.md) — Docker and deployment
- [Agent Rules](../agents/rules/README.md) — Mandatory rules for AI agents
- [Verification Report](../verification.md) — Phase 1 and Phase 3 validation results
