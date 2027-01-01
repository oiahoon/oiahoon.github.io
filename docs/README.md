# Joey's Notes Documentation

**Project:** Joey's Notes - Modern Astro Blog  
**Status:** Active / Improving  
**Last Updated:** 2027-01-01

## Current Baseline (Source of Truth)

This document is the single baseline entry for current project status. Metrics below are validated from local build output.

### Verified Metrics

| Metric | Current Value | Verified By | Date |
|---|---:|---|---|
| Build Time | 1.06s | `npm run build` | 2027-01-01 |
| Pages Generated | 340 | `npm run build` | 2027-01-01 |
| Build Result | Success | `npm run build` | 2027-01-01 |

### Verification Command

```bash
npm run build
```

## Documentation Map

### Planning & Progress
- **[Agent Context Router](agent/index.md)** - layered context entry for Codex, Claude Code, Cursor, Copilot, and other coding agents; load task-specific context on demand
- **[Project Analysis and Improvement Plan](project-analysis-and-improvement-plan.md)** - execution plan and priorities
- **[Improvement Progress](improvement-progress.md)** - ongoing implementation log and status board
- **[UX Review](ux-review.md)** - Product, UI/UX, and Developer review of real reading and publishing experience
- **[Improvement Backlog](improvement-backlog.md)** - prioritized follow-up work for reading, photography, and publishing workflows

### Historical Records (Archive)
- **[Phase 1 Progress](phase1-progress.md)** - historical migration/setup record (2025-10)
- **[Phase 2 Progress](phase2-progress.md)** - historical implementation record (2025-10)
- **[Phase 3 Progress](phase3-progress.md)** - historical optimization/deployment record (2025-10)

### Feature and Operation Docs
- [Public archive and private backup](archive.md)
- **[Photography Feature Implementation](photography-feature-implementation.md)**
- **[Content Management Guide](content-management-guide.md)**
- **[Publishing Workflow](publishing-workflow.md)**
- **[Build and Deployment Guide](build-and-deployment-guide.md)**
- **[Tag Governance](tag-governance.md)**
- **[Content Health Report](content-health-report.md)**

## Current Improvement Focus

1. **Documentation Baseline Alignment**: remove conflicting numbers and stale status claims.
2. **Technical Debt Reduction**: clean legacy styles and redundant layout structure.
3. **UI/UX Redesign**: modern, minimal, faster-to-read information architecture.
4. **Workflow Hardening**: improve content automation and quality checks.

## Quality Gates

- CI workflow: `.github/workflows/quality-gates.yml`
- Local check:
  - `npm run build`
  - `npm run check:docs-baseline`
  - `npm run check:content-health`
  - `npm run check:security`

## Note on Historical Numbers

Some historical docs contain older numbers such as 48/52 pages and older build timings. Treat those files as historical snapshots, not current status.
