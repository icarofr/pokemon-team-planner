**This is a slopfork of [richi3f/pokemon-team-planner](https://github.com/richi3f/pokemon-team-planner), done to fix some annoyances I had with the OG and was done in one prompt. No care was given to this repo whatsoever.**

# Pokémon Team Planner — Rat Stack Edition

A complete greenfield rebuild of the mainline Pokémon Team Planner built on **Rat Stack** (`https://ratstack.sh`): Effect 4, XState 6 (`@xstate/effect`), Effect UI (`effect/ui`, `effect/ui/html`, `effect/ui/kit`), Tailwind v4, Alchemy Cloudflare infrastructure, removable cartridges, and strict type/lint fences.

## Architecture

- **One contract, every surface (`@poketeam/capability` + `@poketeam/core`)**: Define contracts once with Effect `Schema`, bind handlers with `implement`, and project onto Browser RPC, WebMCP, REST + OpenAPI 3.1, CLI subcommands, MCP stdio, and sandboxed Code Mode.
- **Removable cartridges**:
  - `@poketeam/team-vault`: Durable saved teams (in-memory, local file, and Cloudflare KV Alchemy resource declarations). Detach via `@poketeam/core/team-vault-off`.
  - `@poketeam/events`: Capture-first redacted request & planner analytics behind `EventSink`. Detach via `@poketeam/core/events-off`.
  - `@poketeam/flags`: Typed feature flags with expiry verification (`removeAfter` lint fence) and Config/Memory/Alchemy KV adapters. Detach via `@poketeam/core/flags-off`.
  - `@poketeam/motion`: Dependency-free spring & tween engine + Effect UI adapter for tactile drag-and-drop and card transitions.
  - `@poketeam/devtools`: Development-only capability call recorder and `rat_*` inspection tools, excluded from production bundles.
- **Effect UI Web App (`@poketeam/web`)**: Server-rendered & hydrated Effect UI with drag-and-drop Pokédex-to-slot assignment, slot-to-slot reordering, drag-out removal, keyboard parity, gender/shiny/Terastallize/Gigantamax controls, live generation-accurate Defense & STAB Offense & HM coverage analysis, multi-faceted filtering, URL share sync, and Team Vault persistence.
- **CLI & Agent Surfaces (`@poketeam/cli`)**: Subcommands for every capability plus `serve`, `openapi`, `mcp`, `mcp --code-mode`, and `catalog`.
- **Cloud Infrastructure (`@poketeam/infra`)**: Typed Alchemy Cloudflare Stack (`alchemy.run.ts`) declaring Website, PlannerApi Worker, and cartridge bindings (verified locally; not deployed automatically).

## Quick start

```sh
pnpm install
pnpm dev                                    # Start web app (SSR + hydration + RPC)
pnpm turbo run check test build --summarize # Full Rat Stack verification gate
pnpm cli -- listGames                       # Run CLI surface
pnpm cli -- analyzeTeam --game sv --members '[{"slug":"meowscarada"},{"slug":"skeledirge"},{"slug":"quaquaval"}]'
pnpm cli -- serve --port 3000               # REST API + /openapi.json + /docs
pnpm cli -- mcp                             # MCP server over stdio
pnpm cli -- mcp --code-mode                 # Sandboxed Code Mode MCP server
```
