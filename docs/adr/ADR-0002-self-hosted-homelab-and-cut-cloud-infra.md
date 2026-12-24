# ADR-0002: Self-Hosted Homelab Deployment and Pruning Unused Cloud & UI Seams

- **Status**: Accepted
- **Date**: 2026-12-24
- **Supersedes (in part)**: [ADR-0001](./ADR-0001-cartridge-storage-and-surface-seams.md) (Cloudflare D1/R2/KV declarations and legacy file vault adapter)

## Context

`pokemon-team-planner` runs in production on a self-hosted homelab (`la-machine`) via rootless Podman + systemd Quadlets inside a shell-less distroless Node 24 container behind Caddy (`https://pokeplanner.icaro.fr`) with Uptime Kuma monitoring `GET /healthz`.

An architectural audit identified dead seams inherited from an unused Cloudflare template:

1. **Unused cloud infrastructure**: `apps/infra`, `apps/web/src/website.ts`, and `packages/{team-vault,events,flags}/src/cloudflare.ts` pulled in `alchemy` and `@alchemy.run/cloudflare` (48 transitive packages) for a Cloudflare Workers/D1/R2/KV stack that is never deployed.
2. **Unused optional UI library & legacy adapter**: `@poketeam/motion` had zero production imports (transitions use native CSS + `@starting-style`), and `fileTeamVaultLayer` was superseded by `sqliteTeamVaultLayer` (`node:sqlite`) and untested in CLI/web seams.
3. **Unchecked config & missing health endpoint**: Environment reads were scattered across `process.env` calls (`apps/web/src/server/node-server.ts`, `apps/web/website-build.ts`, `apps/cli/src/seams.ts`), `.env.schema` declared unread variables, and `node-server.js` lacked an explicit `/healthz` endpoint for Uptime Kuma / Quadlet healthchecks.
4. **Shallow pass-throughs & UI duplication**: Duplicate page chrome across `GamePickerApp` and `PlannerApp`, 11 flat filter fields/messages in `PlannerModel`/`PlannerMessage`, and 14 repeated slot-commit/URL-sync blocks.

## Decision

Apply Rat Stack's official _Keep or cut_ guidance (`https://ratstack.sh` — _"No cloud stack (`infra`)"_):

1. **Cut unused cloud & dead seams**:
   - Remove `apps/infra`, `apps/web/src/website.ts`, `packages/*/src/cloudflare.ts`, `packages/team-vault/migrations/`, `packages/team-vault/src/file.ts`, `@poketeam/motion`, and root `.wrangler/`.
   - Keep `apps/web/src/server/entry.server.ts` pure Web-standard `Request → Response` (zero `node:*` imports) so an edge/Workers adapter can be re-mounted later without touching domain or web code.
2. **Centralize typed config (`@poketeam/core/config`)**:
   - Add Rat Stack's `ConfigService` + `PlannerConfig` in `@poketeam/core` (`APP_ENV`, `EVENTS_ENABLED`, `TEAM_VAULT_DB_PATH`, `POKETEAM_FLAGS_OVERRIDES`, `PUBLIC_ORIGIN`, `HOST`, `PORT`) so `.env.schema`, `apps/web`, and `apps/cli` read one typed config source.
3. **Split per-cartridge seams & add production HTTP contracts**:
   - Split `apps/web/src/server/seams.ts` into one thin seam per cartridge (`events-seam.ts`, `flags-seam.ts`, `team-vault-seam.ts`) plus `apps/cli/src/seams.ts` mounting SQLite when `TEAM_VAULT_DB_PATH` is set.
   - Unify routing/origin/static rules in `apps/web/src/server/routes.ts` and `apps/web/src/server/node-app.ts`, adding `GET`/`HEAD /healthz`, explicit `404` on `/__rat/*` in production, `405` on non-GET/HEAD page routes, security headers, and a `production-bundle.test.ts` no-leak proof.
4. **Deepen validation, WebMCP, and UI state**:
   - Enforce unique Pokémon species inside `validateTeamForGame` across all validation callers (`planner-machine.ts`, `saveTeam`, `encodeTeamUrl`, browser vault saves).
   - Register `toWebMcp(publicWebContracts)` during planner hydration when `navigator.modelContext` is present.
   - Extract shared `page-shell-view.ts`, nest `PlannerFilters` + `FilterFacet` (preserving filter-memoized Pokédex results), consolidate slot commits via `commitSlotsPatch`, fix `CopyShareUrlCmd` to report clipboard failure honestly, and tokenize chip badge colors.

## Consequences

- **Positive**: 48 fewer dependencies, zero unused cloud credentials or dead adapters, explicit `/healthz` for homelab monitoring, CI boot-smoke verification of the exact production `node-server.js` entrypoint, and cleaner cartridge boundaries.
- **Trade-off**: Re-introducing Cloudflare Workers/D1/R2/KV in the future requires adding a dedicated infra package and cloud adapters behind the existing `TeamVault`, `EventSink`, and `FeatureFlags` ports, which remain intentionally decoupled and Web-standard portable.
