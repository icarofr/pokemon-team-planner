# Agent instructions

This repository rebuilds the mainline Pokémon Team Planner in **Rat Stack** (`https://ratstack.sh`): Effect 4, XState 6 with `@xstate/effect`, Effect UI + `effect/ui/kit`, Tailwind v4, Alchemy Cloudflare infrastructure, removable cartridges, and strict lint/typecheck fences.

## Commands

- `pnpm install`: install workspace dependencies
- `pnpm dev`: run `@poketeam/web` under Vite SSR + hydration with in-process Effect RPC backend
- `pnpm check`: run `varlock load`, `effect-tsgo tsrs` typechecks across workspaces, type-aware `ultracite` + custom Rat Stack lint plugins, and `oxfmt --check`
- `pnpm fix`: apply Oxfmt and safe lint fixes
- `pnpm test`: run all Vitest suites across the workspace
- `pnpm build`: compile all packages and web bundles
- `pnpm cli -- ...`: build and run the `@poketeam/cli` surface
- `pnpm turbo run check test build --summarize`: required validation gate

## Project law

- **One contract, every surface.** Define shared contracts in `packages/core/src/contracts.ts` with `defineContract`, bind handlers with `implement`, and project them onto CLI, HTTP/OpenAPI, MCP, RPC, Code Mode, and WebMCP through `@poketeam/capability`. Never hand-roll routes, tools, or RPCs outside `packages/capability`.
- **Every way in has a way out.** `saveTeam` pairs with `deleteSavedTeam`; every feature flag declares an explicit `removeAfter` date.
- **Schemas are the contract.** Input, output, and failures are Effect `Schema`.
- **In-process lifecycles are machines.** Finite lifecycles use XState 6 machines run via `createEffectActor` with declared `createEffectLogic` actors and `watchActor`.
- **Cartridges pass the cartridge test.** Each cartridge (`team-vault`, `events`, `flags`, `motion`, `devtools`) owns one job, declares its `ratStack.cartridge` metadata and Alchemy resources, and detaches cleanly at one seam via `@poketeam/core/*-off`.
- **No comments in code.** `no-comments/no-comments` and `no-comments/directive-reason` enforce Lauren Tan's Dune rule. Only tool directives with `-- <reason>` and `SAFETY:` invariants survive.
- **Strict Effect & tests.** Every Effect test uses `it.effect` / `it.prop` from `@effect/vitest`. Prefer property-based tests and XState graph walks over brittle examples.
- **Fence wins over prose.** Never pass `--no-verify` to git. `scripts/vcs-command-policy.js` enforces this in Claude Code and Cursor hooks.

## Packages

- `@poketeam/capability` (`packages/capability`): `defineContract`, `implement`, and `toCommand`, `toHttpApi`, `toToolkit`, `toRpc`, `toRpcGroup`, `toCodeMode`, `toWebMcp`, `CallWatch`, `ActorWatch`, authorization, approval, and conformance vectors.
- `@poketeam/core` (`packages/core`): Pokémon Schemas, mainline game/dex/pokemon/type/version datasets, generation-accurate type analysis, multi-faceted filtering, URL share codec, smart team randomizer, XState 6 + `@xstate/effect` planner session machine, job-shaped ports (`TeamVault`, `EventSink`, `Flags`), `*-off` seams, and shared contracts + capabilities.
- `@poketeam/team-vault` (`packages/team-vault`): Removable cartridge for durable saved teams (in-memory, local file, and Alchemy Cloudflare KV adapters).
- `@poketeam/events` (`packages/events`): Removable cartridge for capture-first redacted analytics behind core's `EventSink` port (memory and Alchemy Cloudflare R2 adapters).
- `@poketeam/flags` (`packages/flags`): Removable cartridge for typed feature flags with expiry verification (`Config`, memory, and Alchemy Cloudflare KV adapters).
- `@poketeam/motion` (`packages/motion`): Removable cartridge for spring and tween physics + Effect UI motion adapter.
- `@poketeam/devtools` (`packages/devtools`): Removable development-only capability call recorder and `rat_*` inspection tools.
- `@poketeam/web` (`apps/web`): Effect UI + `effect/ui/kit` + Tailwind v4 + Vite SSR/hydration web application with drag-and-drop team planning, RPC client, and WebMCP registration.
- `@poketeam/cli` (`apps/cli`): Composition root projecting capabilities to CLI commands, local HTTP/OpenAPI/Scalar server, MCP stdio server, and sandboxed Code Mode.
- `@poketeam/infra` (`apps/infra`): Alchemy Cloudflare Stack declaring Website, PlannerApi Worker, and cartridge resources as one typed Effect program (not deployed automatically).
