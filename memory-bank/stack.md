# Technology Stack

**Repository**: idhanani786/ai-eng-financial-dashboard-context-project
**Last Updated**: Phase 4 Memory Bank (December 4, 2026)

---

## Stack Summary

| Component | Technology | Version | Purpose |
|-----------|-----------|---------|---------|
| **Frontend** | React + TypeScript | 19.2.4 / 6.0.2 | UI framework |
| **Build Tool** | Vite | 8.0.4 (constraint) / 8.0.8 (resolved) | Frontend bundling |
| **Charts** | Recharts | 3.8.1 | Financial data visualization |
| **Styling** | Tailwind CSS | 4.2.2 | Utility-based CSS framework |
| **Testing** | Vitest | 4.1.4 | Frontend unit tests |
| **Backend** | FastAPI | Latest (unpinned) | Web framework |
| **Server** | Uvicorn | Latest (unpinned) | ASGI server |
| **Language** | Python | 3.13-slim (Docker) | Backend runtime |
| **Testing** | Pytest | Latest (unpinned) | Backend unit tests |
| **Debugging** | debugpy | Latest (unpinned) | Python remote debugger |
| **Orchestration** | Docker Compose | v5.8.1 (verified) | Multi-service deployment |

---

## Frontend Stack

### Core Dependencies

**Location**: [frontend/package.json](/frontend/package.json)

**Production Dependencies**:
```json
{
  "react": "^19.2.4",              // React framework
  "react-dom": "^19.2.4",          // React DOM binding
  "recharts": "^3.8.1",            // Chart library
  "tailwind-merge": "^3.5.0",      // Tailwind utilities merging
  "class-variance-authority": "^0.7.1",  // Component styling utilities
  "clsx": "^2.1.1",                // Conditional className utility
  "lucide-react": "^1.8.0"         // Icon library
}
```

**Development Dependencies**:
```json
{
  "typescript": "~6.0.2",          // Type safety
  "vite": "^8.0.4",                // Build tool (resolved to 8.0.8)
  "vitest": "^4.1.4",              // Unit test framework
  "tailwindcss": "^4.2.2",         // CSS framework
  "@tailwindcss/vite": "^4.2.2",   // Tailwind Vite plugin
  "eslint": "^9.39.4",             // Linting
  "@vitejs/plugin-react": "^6.0.1" // React Vite plugin
}
```

### Build Configuration

**Vite Config**: [frontend/vite.config.ts](/frontend/vite.config.ts)

**Key Configuration**:
```typescript
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: 'http://backend:8000',  // Docker Compose service name
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
});
```

**Purpose**:
- Proxies frontend API calls to backend within Docker Compose network
- Eliminates CORS issues in development
- Used by Rule 05: Environment Variable Overrides

**Limitation**: Proxy only works in Docker Compose; local dev requires `VITE_API_BASE_URL` environment variable

### TypeScript Configuration

**tsconfig.json**: Strict mode enabled for type safety

### Testing

**Command**: `npm run test`
**Framework**: Vitest 4.1.4
**Coverage**: `npm run test:coverage` (uses c8/v8)
**Verified Results**: 24 tests PASS (218ms, December 4, 2026)

---

## Backend Stack

### Core Dependencies

**Location**: [backend/requirements.txt](/backend/requirements.txt)

**All Dependencies** (unpinned versions, resolved by pip):
```
fastapi            # Web framework with automatic OpenAPI docs
uvicorn[standard]  # ASGI server
debugpy            # Python remote debugger (port 5678)
pytest             # Unit test framework
pytest-cov         # Code coverage
httpx              # HTTP client (test fixture support)
```

**Note**: Unpinned dependencies are intentional for flexibility but means exact versions may vary between builds. For reproducible builds, use `pip freeze` output.

### FastAPI Application

**Entry Point**: [backend/app/main.py](/backend/app/main.py)

**Structure**:
```python
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

# CORS middleware configured (Rule 02: API Contract Stability requires this)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],       # Allow all origins (adjust for production)
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routes imported from app.routes
from app.routes import router
app.include_router(router)
```

**Key Points**:
- CORS middleware is explicit (not absent)
- Routes organized in separate module
- OpenAPI/Swagger docs available at `/docs`

### API Endpoints

**Location**: [backend/app/routes.py](/backend/app/routes.py) lines 243–393

**9 Total Endpoints**:

| Endpoint | Method | Purpose | Test Status |
|----------|--------|---------|-------------|
| `/health` | GET | Service health check | ✅ MANUAL CHECK |
| `/api/metrics` | GET | All financial movements (pageable) | ✅ MANUAL CHECK |
| `/api/metrics/facets` | GET | Available categories, types, date range | ❌ NOT TESTED |
| `/api/metrics/summary` | GET | Aggregated by day/week/month | ❌ NOT TESTED |
| `/api/metrics/categories/top` | GET | Top categories by amount | ❌ NOT TESTED |
| `/api/metrics/comparison` | GET | Period-over-period comparison | ❌ NOT TESTED |
| `/api/metrics/alerts` | GET | Expense anomaly detection | ❌ NOT TESTED |
| `/api/metrics/b2b` | GET | B2B transactions only | ❌ NOT TESTED |
| `/api/metrics/b2c` | GET | B2C transactions only | ❌ NOT TESTED |

**Manual Endpoint Checks** (December 1, 2026):

`/health` response:
```json
{"status": "ok"}
```

`/api/metrics` response format (sample):
```json
[
  {
    "create_date": "2025-12-01",
    "amount": 5000.00,
    "operation_type": "income",
    "category": "Salary",
    "business_type": "B2C"
  }
]
```

### Testing

**Command**: `python -m pytest backend/tests/ -v`
**Framework**: Pytest
**Coverage**: `pytest --cov=backend/app backend/tests/`
**Verified Results**: 15 tests PASS (Python 3.13 in Docker, December 4, 2026)

**Known Issue**: Python 3.9/3.10 incompatibility with `float | None` syntax (pre-existing; not part of Phase 3)

### Mock Data Generation

**Location**: [backend/app/routes.py](/backend/app/routes.py) lines 71–89

**Function**: `generate_mock_movements()`

**Key Characteristics** (Rule 04: Mock Data Time-Varying):
- **Deterministic**: Uses seed=42 for reproducible randomization
- **Date-Dependent**: Generated month range varies by current date
- **Logic**: `_year_for_month(reference_date, month)` calculates which year for each month
- **Range**: 12 months preceding current date

**Example**:
- On December 1, 2026: Returns Dec 2025 – Nov 2026
- On December 4, 2026: Still returns Dec 2025 – Nov 2026
- On January 15, 2027: Would return Jan 2026 – Dec 2026

**Within Each Generated Month**:
- Each transaction has random day within month: `random.randint(1, 28)`
- Each transaction has random amount
- Category and business_type selected from fixed enums

---

## Docker Compose Architecture

### Services

**Location**: [docker-compose.yml](/docker-compose.yml)

**Two Services**:

#### 1. Frontend Service
```yaml
frontend:
  build: ./frontend
  container_name: financial-dashboard-frontend
  ports:
    - "5173:5173"
  environment:
    # VITE_API_BASE_URL=  # Optional override for backend URL
  volumes:
    - ./frontend/src:/app/src    # Hot reload in dev
  depends_on:
    - backend
  networks:
    - app-network
```

**Purpose**: Vite dev server with React application
**Base Image**: Node.js (from frontend/Dockerfile)
**Port**: 5173 (Vite default)
**Volume Mount**: Enables hot reload for development

#### 2. Backend Service
```yaml
backend:
  build: ./backend
  container_name: financial-dashboard-backend
  ports:
    - "8000:8000"    # FastAPI server
    - "5678:5678"    # Python debugger (debugpy)
  environment:
    PYTHONUNBUFFERED: "1"
    PYTHONDONTWRITEBYTECODE: "1"
  volumes:
    - ./backend/app:/app/app     # Hot reload in dev
  networks:
    - app-network
```

**Purpose**: FastAPI application with Python runtime and debugger
**Base Image**: python:3.13-slim (from backend/Dockerfile)
**Ports**:
  - 8000: FastAPI application
  - 5678: Python debugger (debugpy attached; known frozen-modules warning per Rule 06)
**Volume Mount**: Enables hot reload for development

#### Network Configuration
```yaml
networks:
  app-network:
    driver: bridge
    name: app-network
```

**Purpose**: Service-to-service communication
**DNS**: Services access each other by name (e.g., `http://backend:8000`)

### Startup Commands

**All Verified Commands** (December 1, 2026):

#### Full Stack (Docker) — VERIFIED ✅
```bash
docker compose up --build
```

**Result**: Both services built and started
**Output**: Frontend available at localhost:5173, backend at localhost:8000

#### Full Stack (Cached Images) — NOT TESTED
```bash
docker compose up
```

**Expected**: Uses previously built images
**Prerequisites**: Initial `docker compose up --build` required first

#### Standalone Docker Commands — NOT TESTED

**Frontend Only**:
```bash
cd frontend && npm run dev
```

**Prerequisites**:
- Node.js 18+ installed
- Backend running at localhost:8000 or configured via `VITE_API_BASE_URL`

**Backend Only**:
```bash
cd backend && python -m uvicorn app.main:app --reload
```

**Prerequisites**:
- Python 3.13 (or 3.9+ with compatible syntax)
- Dependencies installed: `pip install -r requirements.txt`

---

## Environment Variables

### Frontend Configuration

**File**: [frontend/.env.example](/frontend/.env.example)

```env
VITE_API_BASE_URL=
```

**Usage**:
- **Empty (default)**: Uses Vite proxy `/api` → `http://backend:8000` (Docker Compose only)
- **Set to URL**: Uses exact URL for backend (e.g., `http://localhost:8000`, `https://api.example.com`)

**Rule Reference**: 05-environment-variable-overrides.md

### Backend Configuration

No `.env` file (FastAPI reads from environment or uses defaults)

**Docker Environment Variables**:
```
PYTHONUNBUFFERED=1       # Unbuffered stdout (real-time logs)
PYTHONDONTWRITEBYTECODE=1  # Don't create __pycache__ (clean containers)
```

---

## Dependency Management

### Frontend

**Package Manager**: npm
**Lock File**: [frontend/package-lock.json](/frontend/package-lock.json)

**Reproducible Installs**:
```bash
npm ci  # Uses lock file (recommended for CI/CD)
npm install  # Updates lock file (use for local dev)
```

**Current Resolved Versions** (from package-lock.json, December 4, 2026):
- Vite: 8.0.8 (resolved from constraint `^8.0.4`)
- React: 19.2.4
- TypeScript: 6.0.2
- Tailwind CSS: 4.2.2

### Backend

**Package Manager**: pip
**Lock File**: None (requirements.txt intentionally unpinned)

**Install**:
```bash
pip install -r requirements.txt
```

**Version Determination**: Resolved by pip at install time
**Reproducibility**: Limited without pinned versions; use `pip freeze > requirements-lock.txt` for reproducible builds

---

## Verification Summary

**Verified Startup** (December 1 & 4, 2026):
- ✅ Docker 29.10.1 operational
- ✅ Docker Compose v5.8.1 operational
- ✅ `docker compose up --build` succeeds
- ✅ Frontend (5173) responds with dashboard
- ✅ Backend (8000) responds with `/health` and `/api/metrics`
- ✅ Debugger (5678) attached (frozen-modules warning present but nonfatal)

**Test Results**:
- ✅ 24 frontend tests PASS (Vitest)
- ✅ 15 backend tests PASS (Pytest)
- ✅ Production build succeeds (0 TypeScript errors)

---

## Related Documentation

- [Product Overview](./product.md) — Features and user workflows
- [Project Status](./status.md) — Current phase and known issues
- [DevOps Conventions](./DEVOPS-CONVENTIONS.md) — Deployment details
- [Agent Rules](../agents/rules/README.md) — Technical constraints and rules
- [Verification Report](../verification.md) — Runtime verification results
