# ADR-0001: Cartridge Storage Primitives and Surface Seams

- **Status**: Partially superseded by [ADR-0002](./ADR-0002-self-hosted-homelab-and-cut-cloud-infra.md) (Cloudflare & file adapters cut for self-hosted homelab)
- **Date**: 2026-12-23

## Context

In the initial Rat Stack rebuild of `pokemon-team-planner`, `apps/web/src/server/seams.ts` mounted `seededMemoryTeamVaultLayer` (an ephemeral in-memory `Ref`) while projecting all 13 capabilities—including mutating vault operations (`saveTeam`, `deleteSavedTeam`, `listSavedTeams`, `getSavedTeam`)—onto the public unauthenticated `/rpc` and `/api/*` web endpoints.

That created three concrete architectural defects:

1. **Privacy & isolation defect**: Every public visitor shared one global mutable vault with no authentication—anyone could read, overwrite, or delete any other visitor's saved squads.
2. **Durability & primitive mismatch**: In-memory state vanished on homelab container restarts, while `packages/team-vault/src/cloudflare.ts` declared Cloudflare KV (eventually consistent, up to 60s stale) instead of Rat Stack's relational storage primitive (SQLite / D1).
3. **Infra & build drift**: `apps/web/src/server/entry.server.ts` exported `prerenderPaths`, yet `vite.config.ts` did not run Rat Stack's prerender build plugin, and `entry.server.ts` duplicated HTTP/RPC wiring with `apps/web/src/dev/backend.ts`.

## Decision

Follow Rat Stack's cartridge model (`https://ratstack.sh/cartridges`) by matching each **cartridge**'s **adapter** to the ownership and consistency model of its **surface**:

1. **Private Device-Owned Web Vault (`@poketeam/team-vault/browser`)**:
   - In the public unauthenticated web app, personal saved teams belong to the visitor's browser, not a shared global server database.
   - Browser vault commands (`LoadVaultCmd`, `SaveTeamCmd`, `DeleteSavedTeamCmd`) run against the `TeamVault` port backed by `@poketeam/team-vault/browser` (`localStorage` via a pure `StorageLike` adapter, with Schema decode/encode validation and corrupt-payload recovery).
   - Shared domain validation (`validateTeamForGame` in `@poketeam/core/domain`) enforces identical max-6, valid-game, and game-legal Pokémon invariants across both browser vault saves and server capabilities (**locality**).
   - Team sharing remains stateless via URL hashes (`#sv+...`), requiring no server account or login friction.

2. **Public Web Server Surface (`publicWebCapabilities` + detached server `TeamVault` seam)**:
   - Public web `/rpc`, `/api/*`, and `/openapi.json` project `publicWebCapabilities` (catalog, filtering, analysis, randomizer, share URL codec, and feature flags)—zero unauthenticated shared-vault mutations.
   - `apps/web/src/server/seams.ts` explicitly detaches server-side `TeamVault` via `@poketeam/core/team-vault-off`, honors `.env.schema` (`EVENTS_ENABLED`, `POKETEAM_FLAGS_OVERRIDES`), and keeps `entry.server.ts` 100% Workers- and Node-portable with zero `node:*` runtime coupling.
   - Both `entry.server.ts` and `dev/backend.ts` share a single deep backend factory (`apps/web/src/server/backend.ts`).

3. **Durable Relational Vault for CLI, MCP, Homelab Operator, and Cloudflare (`@poketeam/team-vault/sqlite` + `@poketeam/team-vault/cloudflare`)**:
   - Upgrade `@poketeam/team-vault` with a real SQLite **adapter** (`@poketeam/team-vault/sqlite`, using Node's built-in `node:sqlite` `DatabaseSync` with WAL mode, idempotent DDL migration, and prepared statements).
   - Upgrade `@poketeam/team-vault/cloudflare` from KV to **Cloudflare D1** (`Cloudflare.D1.Database`) sharing the same SQL schema, aligning `apps/infra/alchemy.run.ts` with Rat Stack's `database` cartridge standard.
   - `apps/cli/src/seams.ts` mounts SQLite when `TEAM_VAULT_DB_PATH` is set (defaulting to a local SQLite database or file/memory fallback) so CLI, MCP, Code Mode, and `poketeam serve` have full durable CRUD over all 13 capabilities.

4. **Canonical Rat Stack Prerender Build & Homelab Production Server**:
   - Port Rat Stack's `website-build.ts` plugin into `apps/web/vite.config.ts` so `vite build` produces client assets, `dist/server/fetch.js`, prerendered HTML for `/`, `/docs`, and all 22 `/plan/<game>` routes, plus styled `dist/client/404.html`.
   - Ship a lean Effect-native Node production server (`apps/web/src/server/node-server.ts`, `pnpm start`) for homelab deployments that serves `/assets/*` with immutable caching, prerendered HTML, and live `/rpc`, `/openapi.json`, and `/docs`.

## Consequences

- **Positive**: Visitors' saved teams are private, instant, offline-capable, and survive homelab restarts. No visitor can mutate or delete another visitor's data. CLI/MCP/Cloudflare operators get real relational SQLite/D1 durability behind the same `TeamVault` **interface**.
- **Positive**: All four `TeamVault` adapters (`memory`, `sqlite`, `file`, `browser`) are verified by a single conformance test suite targeting the `TeamVault` **interface**.
- **Trade-off**: Cross-device cloud sync in the public web UI is intentionally deferred until an authentication cartridge (`auth`) is mounted; until then, URL hash sharing covers cross-device transfer cleanly without accounts.
