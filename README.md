**This is a slopfork of [richi3f/pokemon-team-planner](https://github.com/richi3f/pokemon-team-planner), done to fix some annoyances I had with the OG and was done in one prompt. No care was given to this repo whatsoever.**

# Pokémon Team Planner — Rat Stack Edition

A complete greenfield rebuild of the mainline Pokémon Team Planner built on **Rat Stack** (`https://ratstack.sh`): Effect 4, XState 6 (`@xstate/effect`), Effect UI (`effect/ui`, `effect/ui/html`, `effect/ui/kit`), Tailwind v4, removable cartridges, self-hosted Node 24 production server, and strict type/lint fences.

## Architecture

See [GLOSSARY.md](./GLOSSARY.md), [ADR-0001](./docs/adr/ADR-0001-cartridge-storage-and-surface-seams.md), and [ADR-0002](./docs/adr/ADR-0002-self-hosted-homelab-and-cut-cloud-infra.md) for the domain vocabulary, storage/surface boundaries, and self-hosted homelab rationale.

- **One contract, every surface (`@poketeam/capability` + `@poketeam/core`)**: Define contracts once with Effect `Schema`, bind handlers with `implement`, and project onto Browser RPC, WebMCP, REST + OpenAPI 3.1, CLI subcommands, MCP stdio, and sandboxed Code Mode. The public unauthenticated web surface projects `publicWebCapabilities` (read-only & stateless planning), while CLI, MCP, and Code Mode project the full capability set.
- **Removable cartridges**:
  - `@poketeam/team-vault`: Multi-adapter saved teams behind `TeamVault` — private browser storage (`@poketeam/team-vault/browser`) for public web visitors, durable SQLite (`@poketeam/team-vault/sqlite` via `node:sqlite`) for CLI/homelab operators, and an in-memory adapter for tests. Detach via `@poketeam/core/team-vault-off`.
  - `@poketeam/events`: Capture-first redacted request & planner analytics behind `EventSink`, controlled via `EVENTS_ENABLED`. Detach via `@poketeam/core/events-off`.
  - `@poketeam/flags`: Typed feature flags with expiry verification (`removeAfter` lint fence) and `POKETEAM_FLAGS_OVERRIDES` / memory adapters. Detach via `@poketeam/core/flags-off`.
  - `@poketeam/devtools`: Development-only capability call recorder and `rat_*` inspection tools, excluded from production bundles (verified by `production-bundle.test.ts`).
- **Effect UI Web App (`@poketeam/web`)**: Server-rendered, prerendered (`website-build.ts` emits client assets, `dist/server/fetch.js`, `dist/server/node-server.js`, HTML for `/`, `/docs`, and all 22 `/plan/<game>` routes, plus `404.html`, `robots.txt`, and `sitemap.xml`), and hydrated Effect UI with drag-and-drop party slots, live Defense & STAB Offense & HM coverage analysis, URL share sync, WebMCP registration, `/healthz` healthchecks, and private device-local Team Vault persistence.
- **CLI & Agent Surfaces (`@poketeam/cli`)**: Subcommands for every capability backed by SQLite (`TEAM_VAULT_DB_PATH`) or in-memory vault, plus `serve`, `openapi`, `mcp`, `mcp --code-mode`, and `catalog`.
- **Self-Hosted Production Runtime (`apps/web/src/server/node-server.ts`)**: Lean Effect-native Node 24 HTTP server configured via `PlannerConfig` (`HOST`, `PORT`, `PUBLIC_ORIGIN`), built for rootless Podman / distroless Node 24 containers behind Caddy (`https://pokeplanner.icaro.fr`) with `GET`/`HEAD /healthz`.

## Quick start

```sh
pnpm install
pnpm dev                                    # Start web app (SSR + hydration + RPC + devtools MCP)
pnpm build && pnpm start                    # Build prerendered assets + server and run production Node server
pnpm turbo run check test build --summarize # Full Rat Stack verification gate
pnpm cli -- listGames                       # Run CLI surface
pnpm cli -- analyzeTeam --game sv --members '[{"slug":"meowscarada"},{"slug":"skeledirge"},{"slug":"quaquaval"}]'
pnpm cli -- serve --port 3000               # REST API + /openapi.json + /docs
pnpm cli -- mcp                             # MCP server over stdio
pnpm cli -- mcp --code-mode                 # Sandboxed Code Mode MCP server
```
