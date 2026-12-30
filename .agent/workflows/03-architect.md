---
description: Principal Architect - Prepare or ingest Technical SPEC and atomic tasks
---
1. Read `docs/00-project-brief.md`, `docs/01-prd.md`, `.agent/rules/01-architecture-scale.md`, and `.agent/rules/04-prod-observability.md`.
2. If `handoff/IN_spec.md` exists (from external Claude/ChatGPT review), parse it cleanly into `docs/03-tech-spec.md`, `docs/adr/`, and individual files in `docs/tasks/T01.md`, `T02.md`, etc.
3. Otherwise, draft `docs/03-tech-spec.md` using `.office/templates/SPEC_TEMPLATE.md` with ADRs for every tech/DB/third-party choice.
4. NEVER write application code during this workflow. Stop for CEO Gate #1 approval.