# Pokémon Team Planner — Rat Stack Edition

A greenfield rebuild of [richi3f/pokemon-team-planner](https://github.com/richi3f/pokemon-team-planner) built on **Rat Stack** (`https://ratstack.sh`): Effect 4, XState 6 (`@xstate/effect`), Effect UI (`effect/ui`, `effect/ui/html`, `effect/ui/kit`), Tailwind v4, removable cartridges, and strict type/lint fences.

Live at [pokeplanner.icaro.fr](https://pokeplanner.icaro.fr).

## What this rebuild brings

- **SSR + prerendered `effect/ui/Router` SPA + per-game code splitting**: Server-renders and prerenders `/`, `/docs`, and all 22 `/plan/<game>` routes, then hydrates into an `effect/ui/Router` + `BrowserRouter` SPA with hover-prefetched per-game Pokédex chunks, native CSS View Transitions, scroll restoration, and back/forward state preservation.
- **Tactile team planning**: Drag-and-drop from the Pokédex to specific party slots, drag-to-reorder slots, drag-to-trash removal, keyboard/touch parity, undo toasts, Terastallize/shiny/gender controls, Gigantamax and alternate forms, accessible `effect/ui/kit` overlays, and instant defensive matchup, STAB coverage, and HM tracking matrices.
- **Private device-local Team Vault + stateless URL sharing**: Visitors save and reload named teams privately in their own browser (`@poketeam/team-vault/browser`) without accounts or shared server state, and share any squad via stateless `#game+...` URL hashes.
- **One contract, every surface (`@poketeam/capability` + `@poketeam/core`)**: Define contracts once with Effect `Schema`, bind handlers with `implement`, and project them onto Browser RPC, WebMCP (`navigator.modelContext`), REST + OpenAPI 3.1, CLI subcommands, MCP stdio, and sandboxed Code Mode.
- **Removable cartridges**:
  - `@poketeam/team-vault`: Multi-adapter saved teams behind `TeamVault` — private browser storage (`@poketeam/team-vault/browser`) for web visitors, durable SQLite (`@poketeam/team-vault/sqlite` via `node:sqlite`) for CLI/operator workflows, and in-memory for tests. Detach via `@poketeam/core/team-vault-off`.
  - `@poketeam/events`: Capture-first redacted request and planner analytics behind `EventSink`, gated by `EVENTS_ENABLED`. Detach via `@poketeam/core/events-off`.
  - `@poketeam/flags`: Typed feature flags with expiry verification (`removeAfter` lint fence) and `POKETEAM_FLAGS_OVERRIDES` / memory adapters. Detach via `@poketeam/core/flags-off`.
  - `@poketeam/devtools`: Development-only capability call recorder and `rat_*` inspection tools, verified absent from production bundles.
- **Self-hosted distroless Node 24 runtime**: Ships a minimal multi-stage [Dockerfile](./Dockerfile) running `apps/web/dist/server/node-server.js` on `gcr.io/distroless/nodejs24-debian13:nonroot` with `GET`/`HEAD /healthz`, immutable `/assets/*` caching, and typed `PlannerConfig` (`HOST`, `PORT`, `PUBLIC_ORIGIN`).

See [GLOSSARY.md](./GLOSSARY.md), [ADR-0001](./docs/adr/ADR-0001-cartridge-storage-and-surface-seams.md), and [ADR-0002](./docs/adr/ADR-0002-self-hosted-homelab-and-cut-cloud-infra.md) for the domain vocabulary, storage/surface boundaries, and self-hosted architecture decisions.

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
