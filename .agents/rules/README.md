# Agent Rules Index

**Purpose**: This directory contains work instructions and rules for AI agents operating on this repository. All agents MUST review these rules before taking action on code modifications, feature additions, or infrastructure changes.

## Rules Overview

### Core Rules (Critical Priority)

| Rule | Priority | Category | Summary |
|------|----------|----------|---------|
| [01-dashboard-header-sync.md](01-dashboard-header-sync.md) | Medium | Frontend/Data | Synchronize dashboard header with actual data generation logic |
| [02-api-contract-stability.md](02-api-contract-stability.md) | **Critical** | Backend/Frontend | Maintain API response structure; coordinate frontend/backend changes |
| [03-division-guards.md](03-division-guards.md) | High | Backend/Frontend | Preserve division-by-zero guards in profit percentage calculations |
| [04-mock-data-time-varying.md](04-mock-data-time-varying.md) | Medium | Backend | Document mock data as date-dependent; do not assume static data |
| [05-environment-variable-overrides.md](05-environment-variable-overrides.md) | High | Frontend/DevOps | Use environment variables for backend URLs; support multiple deployments |
| [06-debugger-limitations.md](06-debugger-limitations.md) | Low | DevOps | Document debugger warning as nonfatal; provide alternative debugging strategies |

## Usage Instructions

### For AI Agents

1. **Before starting work**, review rules applicable to your task:
   - Modifying API endpoints? → Read [02-api-contract-stability.md](02-api-contract-stability.md)
   - Changing financial calculations? → Read [03-division-guards.md](03-division-guards.md)
   - Modifying data generation? → Read [01-dashboard-header-sync.md](01-dashboard-header-sync.md) and [04-mock-data-time-varying.md](04-mock-data-time-varying.md)
   - Frontend/backend integration? → Read [05-environment-variable-overrides.md](05-environment-variable-overrides.md)
   - Debugging in Docker? → Read [06-debugger-limitations.md](06-debugger-limitations.md)

2. **Understand the rule**:
   - **Directive**: The core requirement
   - **Background**: Why the rule exists (the risk it mitigates)
   - **Current Implementation**: Where to find relevant code
   - **Rule Application**: Breaking changes to avoid; validation methods

3. **Apply the rule**:
   - Follow the directive before making changes
   - Run validation methods before submitting code
   - Use the checklist provided in each rule

4. **Document compliance**:
   - Mention the rule in commit messages when applicable
   - Add code comments referencing the rule if relevant

### For Code Reviewers

1. **Check rule compliance**:
   - Is the PR addressing a critical rule? ([02-api-contract-stability.md](02-api-contract-stability.md))
   - Are division guards preserved? ([03-division-guards.md](03-division-guards.md))
   - Are environment variables used correctly? ([05-environment-variable-overrides.md](05-environment-variable-overrides.md))

2. **Request fixes** if rules are violated
3. **Approve** if all applicable rules are followed

## Rule Categories

### Frontend Component Organization
- See phase2_findings.md for conventions
- Rules: [01-dashboard-header-sync.md](01-dashboard-header-sync.md), [05-environment-variable-overrides.md](05-environment-variable-overrides.md)

### Backend API and Data Generation
- See phase2_findings.md for conventions
- Rules: [02-api-contract-stability.md](02-api-contract-stability.md), [03-division-guards.md](03-division-guards.md), [04-mock-data-time-varying.md](04-mock-data-time-varying.md)

### DevOps and Deployment
- See phase2_findings.md for conventions
- Rules: [05-environment-variable-overrides.md](05-environment-variable-overrides.md), [06-debugger-limitations.md](06-debugger-limitations.md)

## Validation Methods Summary

Each rule includes:
- **Manual validation**: Visual inspection, testing procedures
- **Automated validation**: Tests, build commands, type checking
- **Documentation validation**: Code comments, README updates

## Future Rules

As the project evolves, additional rules may be added:
- Testing coverage requirements
- Performance benchmarks
- Security scanning procedures
- Dependency update policies

---

**Last Updated**: Phase 3 Implementation  
**Repository**: idhanani786/ai-eng-financial-dashboard-context-project  
**Related Document**: phase2_findings.md (concrete risks and conventions)
