# NEXOPS implementation changelog

## 2026-12-12

- Replaced the dashboard route with a responsive operations workspace covering overview metrics, repositories, incident history, agent command center, and security findings.
- Added a clearly labeled demo data mode so the product can be explored without GitHub credentials, paid AI keys, or a running backend. The dashboard automatically switches to live mode when the API returns connected repositories.
- Added `migrations/001_initial.sql` with workspaces, projects, pipelines, pipeline runs, agents, incidents, repair attempts, audit events, and pgvector incident memory tables plus indexes and constraints.
- Replaced wildcard CORS with an `ALLOWED_ORIGINS` allowlist and narrowed allowed request headers.
- Removed raw project request-body logging to avoid leaking GitHub tokens and added required-field validation.
- Capped GitHub webhook payload reads at 5 MiB and reject payloads without `repository.full_name`.

## Verification

- Frontend: `npm run build`
- Frontend lint: `npm run lint`
- Backend: `go test ./...`
- Full infrastructure verification still requires Docker Desktop because the sandbox does not include the Docker CLI.
