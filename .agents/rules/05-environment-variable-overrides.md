# Rule 5: Enforce Environment Variable Overrides for Cross-Environment Deployments

**Priority**: High  
**Category**: Frontend/DevOps  
**Last Updated**: Phase 3 Implementation

## Directive

**You must NOT** add new hardcoded backend URLs beyond the existing Vite proxy. For non-Docker deployments (standalone frontend, cloud hosting, Kubernetes), require `VITE_API_BASE_URL` environment variable configuration before build. Document deployment instructions for each environment (Docker Compose, standalone, cloud).

## Background

**Risk Identified**: [vite.config.ts](/frontend/vite.config.ts) hardcodes proxy target to `http://backend:8000`, which only works in Docker Compose development. Standalone deployments or different network topologies (e.g., Kubernetes) must override via environment variable but this is undocumented.

**Current State**:
- **Development** (Docker Compose): Vite proxy works in dev mode only
- **Production**: Requires `VITE_API_BASE_URL` environment variable
- **Documentation**: Exists in [frontend/.env.example](/frontend/.env.example) but deployment guide is incomplete

## Current Implementation

### Vite Proxy Configuration

**File**: [frontend/vite.config.ts](/frontend/vite.config.ts)  
**Lines**: 10-16
```typescript
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": {
        target: "http://backend:8000",  // Hardcoded service name (Docker Compose)
        changeOrigin: true,
      },
    },
  },
});
```

**How it works**:
- Vite dev server listens on `http://localhost:5173`
- Requests to `/api/*` are proxied to `http://backend:8000`
- **Service name `backend`**: Resolves via Docker Compose internal DNS only
- **Dev mode only**: Proxy is NOT included in production build (`dist/`)

### Environment Variable Override

**File**: [frontend/.env.example](/frontend/.env.example)
```
VITE_API_BASE_URL=
```

**Usage in frontend** (assumed in [App.tsx](/frontend/src/App.tsx)):
```typescript
const apiBase = import.meta.env.VITE_API_BASE_URL || '/api';
const url = `${apiBase}/metrics`;
const response = await fetch(url);
```

**How it works**:
- If `VITE_API_BASE_URL` is set at build time, frontend uses it
- If empty or unset: Frontend defaults to `/api` (which works in Docker dev via proxy)
- In production static build: Must set `VITE_API_BASE_URL` to actual backend URL

### Docker Compose Port Configuration

**File**: [docker-compose.yml](/docker-compose.yml)
```yaml
services:
  frontend:
    # ... 
    ports:
      - "5173:5173"  # Vite dev server
  backend:
    # ...
    ports:
      - "8000:8000"  # FastAPI backend
```

## Rule Application

### Scenario 1: Docker Compose Development (Current)

✅ **Supported**:
- Run: `docker compose up --build`
- Frontend dev server starts with proxy configured
- Requests to `/api/*` automatically proxy to `backend:8000`
- No environment variable needed

**Requirement**: Do NOT modify proxy config for one-off use cases.

### Scenario 2: Standalone Frontend Build (Production)

❌ **Currently Unsupported**:
- Build frontend: `npm run build` (creates `dist/` directory)
- Deploy `dist/` to static hosting (e.g., GitHub Pages, Netlify, Vercel)
- Requests to `/api/*` fail (no proxy in static build)

✅ **Fix Required**:
1. Set `VITE_API_BASE_URL` environment variable before build:
   ```bash
   export VITE_API_BASE_URL=https://api.example.com
   npm run build
   ```
2. Deploy `dist/` to static host
3. Frontend requests go to `https://api.example.com/metrics`

**Requirement**: Document this in [README.md](/README.md) or deployment guide

### Scenario 3: Kubernetes or Cloud Deployment

❌ **Currently Unsupported**:
- Kubernetes Service discovery uses different DNS names (e.g., `backend.default.svc.cluster.local`)
- Hardcoded `http://backend:8000` does not resolve

✅ **Fix Required**:
1. Create Kubernetes manifests with appropriate service discovery
2. Set `VITE_API_BASE_URL` to Kubernetes service endpoint:
   ```bash
   export VITE_API_BASE_URL=http://backend.default.svc.cluster.local:8000
   npm run build
   ```
3. Deploy frontend container

**Requirement**: Consider as future improvement; document in roadmap

## Breaking Changes to Avoid

**Scenario 1: Adding hardcoded backend URL in component**
- ❌ Incorrect code (frontend/src/App.tsx):
  ```typescript
  const response = await fetch('http://production-backend:8000/api/metrics');
  ```
- 🔴 **Impact**: URL is hardcoded for one environment; breaks in others
- ✅ **Fix**: Use environment variable:
  ```typescript
  const apiBase = import.meta.env.VITE_API_BASE_URL || '/api';
  const response = await fetch(`${apiBase}/api/metrics`);
  ```

**Scenario 2: Hardcoding full URLs in multiple components**
- ❌ Incorrect code (scattered across frontend):
  ```typescript
  // App.tsx
  fetch('http://backend:8000/api/metrics');
  // Dashboard.tsx
  fetch('http://backend:8000/api/kpis');
  // etc.
  ```
- 🔴 **Impact**: URL hardcoding is duplicated; difficult to change
- ✅ **Fix**: Centralize URL construction:
  ```typescript
  // lib/api-client.ts (single source of truth)
  const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';
  export const fetchMetrics = () => fetch(`${API_BASE}/metrics`);
  export const fetchKPIs = () => fetch(`${API_BASE}/kpis`);
  
  // App.tsx
  import { fetchMetrics } from './lib/api-client';
  const data = await fetchMetrics();
  ```

**Scenario 3: Modifying Vite proxy for specific deployment**
- ❌ Incorrect code (vite.config.ts):
  ```typescript
  proxy: {
    "/api": {
      target: process.env.BACKEND_URL || "http://backend:8000",  // Anti-pattern
      changeOrigin: true,
    },
  }
  ```
- 🔴 **Impact**: Vite proxy config becomes deployment-specific; confuses local dev
- ✅ **Fix**: Keep proxy as-is for Docker Compose dev; use environment variable for production:
  ```typescript
  // vite.config.ts (unchanged for Docker Compose dev)
  proxy: {
    "/api": {
      target: "http://backend:8000",
      changeOrigin: true,
    },
  }
  
  // For production: Set VITE_API_BASE_URL before build
  ```

## Validation Method

### Documentation Validation

1. **[README.md](/README.md) or deployment guide includes**:
   - [ ] Instructions for Docker Compose dev setup (current)
   - [ ] Instructions for standalone frontend build + deployment
   - [ ] Example VITE_API_BASE_URL configurations for different environments
   - [ ] Warning that Vite proxy only works in dev mode

2. **[frontend/.env.example](/frontend/.env.example) documents**:
   - [ ] `VITE_API_BASE_URL` description
   - [ ] Example values for different deployments

3. **Code comments in [App.tsx](/frontend/src/App.tsx) or API client explain**:
   - [ ] How API base URL is determined
   - [ ] Example: "Falls back to `/api` for Docker Compose dev"

### Build Testing

1. **Docker Compose (dev)**:
   ```bash
   docker compose up --build
   # Visit http://localhost:5173
   # Verify dashboard loads, no CORS errors
   ```

2. **Standalone build (production)**:
   ```bash
   export VITE_API_BASE_URL=http://localhost:8000
   npm run build
   # Serve dist/ with static server
   npx serve dist/
   # Visit http://localhost:3000
   # Verify dashboard loads
   ```

3. **Build with custom backend URL**:
   ```bash
   export VITE_API_BASE_URL=https://api.production.example.com
   npm run build
   # Build succeeds, VITE_API_BASE_URL is baked into dist/
   ```

4. **Verify environment variable is baked into build**:
   ```bash
   grep -r "https://api.production.example.com" dist/
   # Should find references in built JavaScript
   ```

## Environment Variable Checklist

Before deploying frontend to new environment:

- [ ] I have set `VITE_API_BASE_URL` to the correct backend URL
- [ ] I have run `npm run build` with environment variable set
- [ ] I have verified `dist/` contains correct backend URL in built files
- [ ] I have tested frontend deployment against actual backend
- [ ] I have documented the deployment procedure in README or deployment guide
- [ ] I have NOT hardcoded URLs in component code (using env var instead)
- [ ] I have NOT modified vite.config.ts proxy for deployment-specific behavior

## Deployment Procedure Template

**Add to README.md or create DEPLOYMENT.md**:

```markdown
## Deployment Guide

### Development (Docker Compose)
```bash
docker compose up --build
# Frontend available at http://localhost:5173
# Vite proxy handles /api calls to http://backend:8000
```

### Production (Standalone Frontend + Backend)

1. **Build frontend with backend URL**:
   ```bash
   export VITE_API_BASE_URL=https://api.example.com
   npm run build
   ```

2. **Deploy dist/ to static hosting**:
   ```bash
   # Example: Deploy to GitHub Pages, Netlify, Vercel, etc.
   # Follow provider's deployment guide
   ```

3. **Verify**:
   - Frontend loads without CORS errors
   - API calls to `https://api.example.com/api/metrics` succeed

### Kubernetes (Future)

Requires Kubernetes manifests and service discovery configuration.
(To be implemented in future phase)

```

## Related Risks

- Risk 5: Vite Proxy Configuration Uses Service Discovery Name (phase2_findings.md)

## Examples

**Example 1: Correct environment variable usage**
```bash
# Docker Compose: No variable needed (uses proxy)
docker compose up --build

# Standalone: Set backend URL
export VITE_API_BASE_URL=http://api.example.com
npm run build
npm run preview  # or deploy dist/

# Production: Bake URL into build
export VITE_API_BASE_URL=https://production-api.example.com
npm run build
# Deploy dist/
```

**Example 2: Correct code structure**
```typescript
// lib/config.ts (single source of truth)
export const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

// App.tsx
import { API_BASE } from './lib/config';

const response = await fetch(`${API_BASE}/metrics`);
```

---

**Rule Source**: phase2_findings.md, Risk 5, Rule 5  
**Enforcement**: Code review + build/deployment verification  
**Status**: Active / Enforced by AI agents
