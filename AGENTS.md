# Agent instructions

This repository rebuilds the mainline Pokémon Team Planner in **Rat Stack** (`https://ratstack.sh`): Effect 4, XState 6 with `@xstate/effect`, Effect UI + `effect/ui/kit`, Tailwind v4, removable cartridges, self-hosted Node 24 / Podman production server, and strict lint/typecheck fences.

## Commands

- `pnpm install`: install workspace dependencies
- `pnpm dev`: run `@poketeam/web` under Vite SSR + hydration with in-process Effect RPC backend and dev-only `/__rat/mcp`
- `pnpm start`: run the built production Node server (`apps/web/dist/server/node-server.js`)
- `pnpm check`: run `pnpm run lockfile:check`, `varlock load`, `effect-tsgo tsrs` typechecks across workspaces, `check:landmines` budget verification, type-aware `ultracite` + custom Rat Stack lint plugins, and `oxfmt --check`
- `pnpm check:landmines`: verify zero unrecorded test/schema-compile landmine budgets against `tools/oxlint/landmines/baseline.json`
- `pnpm fix`: apply Oxfmt and safe lint fixes
- `pnpm test`: run all Vitest suites across the workspace
- `pnpm build`: compile all packages and prerendered web bundles
- `pnpm cli -- ...`: build and run the `@poketeam/cli` surface
- `pnpm turbo run check test build --summarize`: required validation gate

## Project law

- **One contract, every surface.** Define shared contracts in `packages/core/src/contracts.ts` with `defineContract`, bind handlers with `implement`, and project them onto CLI, HTTP/OpenAPI, MCP, RPC, Code Mode, and WebMCP through `@poketeam/capability`. Never hand-roll routes, tools, or RPCs outside `packages/capability`.
- **Every way in has a way out.** `saveTeam` pairs with `deleteSavedTeam`; every feature flag declares an explicit `removeAfter` date.
- **Schemas are the contract.** Input, output, and failures are Effect `Schema`.
- **One typed config.** Read runtime settings through `PlannerConfig` (`@poketeam/core/config`), backed by `.env.schema` (`varlock load`).
- **In-process lifecycles are machines.** Finite lifecycles use XState 6 machines run via `createEffectActor` with declared `createEffectLogic` actors and `watchActor`.
- **Cartridges pass the cartridge test.** Each cartridge (`team-vault`, `events`, `flags`, `devtools`) owns one job, declares its `ratStack.cartridge` metadata, mounts at one thin seam (`apps/web/src/server/*-seam.ts`, `apps/cli/src/seams.ts`), and detaches cleanly via `@poketeam/core/*-off`.
- **No comments in code.** `no-comments/no-comments` and `no-comments/directive-reason` enforce Lauren Tan's Dune rule. Only tool directives with `-- <reason>` and `SAFETY:` invariants survive.
- **Strict Effect & tests.** Every Effect test uses `it.effect` / `it.prop` from `@effect/vitest`. Prefer property-based tests and XState graph walks over brittle examples.
- **Fence wins over prose.** Never pass `--no-verify` to git. `scripts/vcs-command-policy.js` enforces this in Claude Code and Cursor hooks.

## Packages

- `@poketeam/capability` (`packages/capability`): `defineContract`, `implement`, and `toCommand`, `toHttpApi`, `toToolkit`, `toRpc`, `toRpcGroup`, `toCodeMode`, `toWebMcp`, `CallWatch`, `ActorWatch`, authorization, approval, and conformance vectors.
- `@poketeam/core` (`packages/core`): Pokémon Schemas, typed `PlannerConfig` (`ConfigService`), mainline game/dex/pokemon/type/version datasets, generation-accurate type analysis, multi-faceted filtering, URL share codec, smart team randomizer, XState 6 + `@xstate/effect` planner session machine, job-shaped ports (`TeamVault`, `EventSink`, `FeatureFlags`), `*-off` seams, and shared contracts + capabilities.
- `@poketeam/team-vault` (`packages/team-vault`): Removable cartridge for saved teams (browser `localStorage`, durable `node:sqlite`, and in-memory adapters).
- `@poketeam/events` (`packages/events`): Removable cartridge for capture-first redacted analytics behind core's `EventSink` port.
- `@poketeam/flags` (`packages/flags`): Removable cartridge for typed feature flags with expiry verification (`Config` and memory/override adapters).
- `@poketeam/devtools` (`packages/devtools`): Removable development-only capability call recorder and `rat_*` inspection tools, proven absent from production bundles.
- `@poketeam/web` (`apps/web`): Effect UI (`effect/ui/Router` + `BrowserRouter` + `effect/ui/kit`) + Tailwind v4 + Vite SSR/prerender/hydration SPA with hover-prefetched per-game Pokédex chunks, drag-and-drop team planning, WebMCP registration, `/healthz`, and self-hosted Node 24 server.
- `@poketeam/cli` (`apps/cli`): Composition root projecting capabilities to CLI commands, local HTTP/OpenAPI/Scalar server, MCP stdio server, and sandboxed Code Mode.
