# DevOps and Deployment Conventions

**Purpose**: Documented DevOps, Docker, and deployment conventions. AI agents should follow these when modifying Docker configuration, environment variables, or deployment procedures.

**Last Updated**: Phase 4 Memory Bank

---

## Docker Compose Configuration

### Directory Layout
```
.
├── docker-compose.yml     # Service orchestration
├── Dockerfile             # (if individual build configs)
├── frontend/
│   ├── Dockerfile
│   ├── .env.example       # Environment variable template
│   └── vite.config.ts     # Vite configuration with proxy
└── backend/
    ├── Dockerfile
    └── requirements.txt   # Python dependencies
```

**Evidence**: Repository structure verified in phase2_findings.md

### Docker Compose Services

**Location**: [docker-compose.yml](/docker-compose.yml)

**Configuration**:
```yaml
version: '3.8'

services:
  frontend:
    build: ./frontend
    ports:
      - "5173:5173"  # Vite dev server
    environment:
      # VITE_API_BASE_URL= (optional for override)
    volumes:
      - ./frontend/src:/app/src  # Hot reload in dev
    depends_on:
      - backend

  backend:
    build: ./backend
    ports:
      - "8000:8000"  # FastAPI server
      - "5678:5678"  # Debugger port
    environment:
      PYTHONUNBUFFERED: "1"
      PYTHONDONTWRITEBYTECODE: "1"
    volumes:
      - ./backend/app:/app/app  # Hot reload in dev

networks:
  default:
    name: app-network
    driver: bridge
```

**Key Points**:
- **Frontend port 5173**: Vite development server
- **Backend port 8000**: FastAPI application
- **Debugger port 5678**: Python debugger (debugpy)
- **Service names** (`frontend`, `backend`): Used for internal DNS
- **Networks**: Bridge network for service-to-service communication

**Evidence**: [docker-compose.yml](/docker-compose.yml)

---

## Environment Variables

### Frontend Environment Variables

**Location**: [frontend/.env.example](/frontend/.env.example)

**Configuration**:
```env
VITE_API_BASE_URL=
```

**Usage**:
- **Empty (default)**: Frontend uses `/api` proxy (Docker Compose dev mode only)
- **Set to URL**: Frontend uses exact URL (e.g., `http://localhost:8000`, `https://api.example.com`)

### Environment Variable Hierarchy

1. **Docker Compose (development)**:
   ```bash
   docker compose up --build
   # Vite proxy handles /api calls to http://backend:8000
   # VITE_API_BASE_URL not needed
   ```

2. **Standalone Build (production)**:
   ```bash
   export VITE_API_BASE_URL=http://api.example.com
   npm run build
   # Build embeds URL into dist/
   # Deploy dist/ to static hosting
   ```

3. **Cloud/Kubernetes (future)**:
   ```bash
   export VITE_API_BASE_URL=http://backend.default.svc.cluster.local:8000
   npm run build
   # Kubernetes service discovery
   ```

**Evidence**: [.env.example](/frontend/.env.example), [vite.config.ts](/frontend/vite.config.ts)

---

## Vite Development Proxy

### Proxy Configuration

**Location**: [frontend/vite.config.ts](/frontend/vite.config.ts)

**Configuration**:
```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": {
        target: "http://backend:8000",  // Service discovery name
        changeOrigin: true,              // Allow cross-origin
      },
    },
  },
});
```

**How It Works**:
- Vite dev server runs on `http://localhost:5173`
- Requests to `/api/*` are proxied to `http://backend:8000`
- **Service name `backend`**: Resolves via Docker Compose internal DNS only
- **Dev mode only**: Proxy is NOT included in production build (`dist/`)

**Key Points**:
- **Docker Compose**: Proxy works because service names resolve internally
- **Standalone**: Proxy doesn't work (no service discovery); must use `VITE_API_BASE_URL`
- **Never hardcode `/api` URLs in component code**; use environment variables

**Evidence**: [vite.config.ts](/frontend/vite.config.ts) line 12

---

## Git Configuration

### .gitignore

**Location**: [.gitignore](/.gitignore)

**Pattern**:
```gitignore
# Environment files
.env*
!.env.example

# Node dependencies
node_modules/
package-lock.json (if regeneratable)

# Python
__pycache__/
*.pyc
.Python
venv/

# IDE
.vscode/
.idea/
*.swp
*.swo

# Build output
dist/
build/
*.egg-info/

# OS
.DS_Store
Thumbs.db
```

**Key Points**:
- **Exclude `.env` files** (secrets not committed)
- **Include `.env.example`** (template for developers)
- **Exclude `node_modules/` and `__pycache__/`** (regeneratable)
- **Exclude `.git`-specific files and OS files**

**Evidence**: [.gitignore](/.gitignore)

---

## Startup and Deployment

### Development Startup

```bash
# Clone repository
git clone <repo-url>
cd ai-eng-financial-dashboard-context-project

# Start Docker Compose
docker compose up --build

# Access dashboard
# Frontend: http://localhost:5173
# Backend: http://localhost:8000
# Health: http://localhost:8000/health
```

**Output Example**:
```
backend  | INFO:     Uvicorn running on http://0.0.0.0:8000
frontend | VITE v8.0.8  ready in 234 ms
```

### Production Deployment

**Step 1: Build Frontend**
```bash
export VITE_API_BASE_URL=https://api.production.example.com
npm run build
# Output: frontend/dist/
```

**Step 2: Build Backend**
```bash
# Docker build or standard Python setup
docker build -t backend-app ./backend
```

**Step 3: Deploy**
```bash
# Option A: Docker Compose with production settings
docker compose -f docker-compose.prod.yml up

# Option B: Kubernetes (future)
kubectl apply -f k8s/

# Option C: Static hosting (frontend only) + separate backend
# Deploy dist/ to CDN/hosting
# Configure backend at separate domain
```

**Key Points**:
- **Frontend must have `VITE_API_BASE_URL` set before build**
- **Backend URL is baked into build artifacts**
- **Cannot reuse same build for different backend URLs**

---

## Health Checks and Verification

### Docker Compose Health

```bash
# Check services running
docker compose ps

# View logs
docker compose logs -f backend
docker compose logs -f frontend

# Stop services
docker compose down
```

### Endpoint Verification

```bash
# Health check
curl http://localhost:8000/health
# Expected: {"status":"ok"}

# API metrics
curl http://localhost:8000/api/metrics | jq '.[] | .create_date' | head -5
# Expected: ISO dates from 12-month window

# Frontend
curl http://localhost:5173
# Expected: HTML dashboard (or 302 redirect)
```

### Browser Verification

1. **Dashboard**: http://localhost:5173
   - Should display KPI cards (income, outcome, profit)
   - Should display charts (income/outcome trends, profit percentage)
   - Should have "2024 - Full Year" header (or current period)

2. **Developer Tools**: Open browser console
   - No CORS errors
   - No fetch failures
   - No TypeScript/runtime errors

---

## Debugger Port and Configuration

### Debugger Port

**Port**: 5678 (exposed in docker-compose.yml)

**Configuration**:
```yaml
backend:
  ports:
    - "5678:5678"  # Debugger port (debugpy)
```

### IDE Debugger Setup (VS Code Example)

```json
// .vscode/launch.json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Python: Remote Attach",
      "type": "python",
      "request": "attach",
      "port": 5678,
      "host": "localhost",
      "pathMapping": {
        "/app": "${workspaceFolder}/backend"
      }
    }
  ]
}
```

### Known Limitation

**Frozen-Modules Warning**:
```
Debugger warning: It seems that frozen modules are being used, which may make 
the debugger miss breakpoints...
```

This is a known, nonfatal issue in Docker Python environments. See [.agents/rules/06-debugger-limitations.md](/.agents/rules/06-debugger-limitations.md) for workarounds.

**Workaround**: Use logging instead of breakpoints
```python
import logging
logger = logging.getLogger(__name__)
logger.debug(f"Value: {variable}")
```

**Evidence**: [.agents/rules/06-debugger-limitations.md](/.agents/rules/06-debugger-limitations.md)

---

## Configuration Management

### Environment-Specific Configuration

**Development** (docker-compose.yml):
- Vite proxy enabled
- Hot reload enabled
- Debug logging enabled
- Debugger exposed

**Production** (future):
- Vite proxy disabled (use VITE_API_BASE_URL)
- Minified builds
- Error tracking/logging
- Debugger disabled (or restricted)

### Secrets Management

**Current (Development)**:
- No secrets in code
- API is public (all_origins CORS)
- Mock data only (no real financial data)

**Production (Future)**:
- Use environment secrets (GitHub Secrets, CI/CD platforms)
- Restrict CORS to specific origins
- Implement authentication/authorization
- Use secure credential management

---

## Common Issues and Resolutions

| Issue | Cause | Resolution |
|-------|-------|-----------|
| `Connection refused: backend:8000` | Docker network issue | Ensure both services on same network; check docker compose logs |
| `CORS error in browser` | Backend not allowing origin | Check CORSMiddleware config in main.py |
| `Vite proxy not working` | Using production build | Vite proxy is dev-only; use VITE_API_BASE_URL for production |
| `Debugger not stopping at breakpoints` | Frozen modules | Use logging/print statements instead (see Rule 6) |
| `Module not found errors` | Missing dependencies | Run `npm install` (frontend) or `pip install -r requirements.txt` (backend) |

---

## Related Documents

- [phase2_findings.md](/phase2_findings.md): DevOps conventions verified
- [.agents/rules/05-environment-variable-overrides.md](/.agents/rules/05-environment-variable-overrides.md): Environment variable usage rules
- [.agents/rules/06-debugger-limitations.md](/.agents/rules/06-debugger-limitations.md): Debugger limitations and workarounds

---

**Last Updated**: Phase 4 Memory Bank  
**Scope**: DevOps, Docker, and deployment conventions
