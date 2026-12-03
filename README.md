# Opsway Frontend Monorepo

TypeScript monorepo for all Opsway web applications and shared UI/shell packages, powered by **pnpm**, **Turborepo**, **React 19**, **Vite 8**, **Next.js 16**, and **Material UI**.

## Architecture: Hub & Product Spokes

Opsway follows a **Hub Control Plane + Standardized Product Spokes** architecture:

- **Opsway Hub (`apps/hub` → `my.opsway.eu`)** owns all cross-product UI: authentication/OAuth, suite overview, service catalog, usage & billing, team & access, workspace settings (general, integrations, API keys), and account security.
- **Product Spokes** (`monitoring`, `log-search`, `agent-context`, `agents`) render only their own product workflows, product-specific settings, and `/info` guide pages. They share session state, the 9-dot app switcher, cross-subdomain team switching (`opsway_team_id`), quota banners, and Hub deep-links via `@opsway/shell`.

## Workspace Layout

### Applications (`apps/`)

| App | Domain(s) | Stack | Dev Port | Mock Mode |
| --- | --- | --- | --- | --- |
| `apps/hub` | `my.opsway.eu`, `app.opsway.eu` | Vite 8 + React 19 + MUI Joy | `5173` | `start:mocked` |
| `apps/monitoring` | `monitoring.opsway.eu` | Vite 8 + React 19 + MUI Joy | `5173` | `start:mocked` |
| `apps/agents` | `agents.opsway.eu` | Vite 8 + React 19 + MUI Joy | `5173` | `start:mocked` |
| `apps/agent-context` | `agent-context.opsway.eu` | Vite 8 + React 19 + MUI Joy | `5173` | `start:mocked` |
| `apps/log-search` | `logs.opsway.eu` | Next.js 16 + React 19 + MUI Material + Tailwind CSS 4 | `3000` | — |
| `apps/dashboard` | `pantomath.opsway.eu` (legacy/shared) | Vite 8 + React 19 + MUI Joy | `5173` | `start:mocked` |
| `apps/status-page` | `status.opsway.eu` + custom domains | Vite 8 + React 19 + MUI Material | `5174` | — |
| `apps/website` | `opsway.eu`, `www.opsway.eu` | Vite 8 + React 19 + MUI Joy + TanStack Router | `5175` | — |

### Shared Packages (`packages/`)

| Package | Description |
| --- | --- |
| `@opsway/shell` (`packages/shell`) | Universal Hub/Spoke chrome and session SDK: `OpswayTopBar`, `OpswaySessionProvider` / `useOpswaySession`, `OpswayQuotaBanner`, `ProductBillingShell`, `ProductUsageCard`, `AgentInvestigationWidget`, `SUITE_APPS`, and Hub URL helpers. |
| `@opsway/ui` (`packages/ui`) | Shared MUI/Emotion theme tokens and reusable UI primitives. |

## Prerequisites

- **Node.js 22+**
- **pnpm 8.6+** (strict workspace resolution — always use `pnpm`, never `npm` or `yarn`)

```bash
pnpm install
```

To add a dependency to a specific app or package:

```bash
pnpm --filter <app-or-package> add <dependency>
```

## Common Commands

Run from the repository root:

```bash
# Start all dev servers in parallel
pnpm dev

# Start a single app
pnpm --filter hub dev
pnpm --filter monitoring dev

# Start a Vite app with mocked API responses (VITE_MOCKED=true)
pnpm --filter monitoring start:mocked

# Build all apps and packages
pnpm build

# Lint (oxlint with --deny-warnings)
pnpm lint

# Typecheck (tsc --noEmit)
pnpm typecheck

# Unit tests (Vitest)
pnpm test

# Unused files/exports/dependencies check (Knip)
pnpm knip

# Run lint, typecheck, tests, and knip together
pnpm check

# Format with Prettier
pnpm format
```

### End-to-End & Mutation Testing

```bash
# Playwright E2E tests (e2e/)
pnpm exec playwright test

# Stryker mutation testing
pnpm exec stryker run
```

## CI/CD & Deployment

- Each app has a dedicated path-filtered GitHub Actions workflow in `.github/workflows/` (`hub.yaml`, `monitoring.yaml`, `agents.yaml`, `agent-context.yaml`, `log-search.yaml`, `dashboard.yaml`, `status-page.yaml`, `website.yaml`) that builds and pushes `naueramant/opsway-<app>` images via the self-hosted `arc-runner-set`.
- Kubernetes manifests and Kong Ingress rules are managed via Flux CD in [`opsway-io/cluster`](https://github.com/opsway-io/cluster).
