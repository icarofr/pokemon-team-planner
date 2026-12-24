# Domain Glossary

Canonical terms for the Pokémon Team Planner Rat Stack architecture. Code identifiers, contracts, ADRs, and tests use these exact names.

## Domain Terms

- **Game (`GameSummary`)**: A supported mainline or spin-off Pokémon release (identified by slug, e.g. `sv`, `rse`, `rby`), carrying generation, version exclusives, regional Pokédex sections, type chart rules, and mechanic flags (`mega`, `gmax`, `tera`, `hms`).
- **Dex (`DexSection`)**: Ordered regional or national sections of legal Pokémon forms (`PokemonCard`) available inside a specific **Game**.
- **Slot**: One of six ordered positions (`0..5`) in a player's active party.
- **Team**: Up to six unique `TeamMemberSpec` entries for a single **Game**, optionally carrying per-member modifiers (`female`, `shiny`, `teraType`; Gigantamax and alternate forms are distinct `slug` entries). Validated by the shared pure domain helper `validateTeamForGame`.
- **Share Hash**: Stateless URL fragment encoding a **Game** and **Team** (e.g. `#sv+meowscarada+skeledirge`), round-tripped by `encodeTeamHash` and `decodeTeamHash`.
- **TeamVault (`TeamVault`)**: Job-shaped `Context.Service` port in `@poketeam/core` for saving, listing, fetching, and deleting named teams.

## Architecture Vocabulary

- **Module**: A unit of code with a clear boundary (a package, a cartridge adapter, or a cohesive feature/server unit).
- **Interface**: The narrow public contract a **module** exposes (e.g. `TeamVault`, `EventSink`, `FeatureFlags`, `PlannerConfig`, `defineContract`). Tests target the **interface** directly.
- **Depth**: The ratio of complexity hidden inside a **module** to the surface area of its **interface**. Prefer deep modules over shallow pass-through wrappers.
- **Seam**: The explicit boundary where a capability, cartridge, or transport is wired in or detached (`apps/web/src/server/*-seam.ts`, `apps/cli/src/seams.ts`, `*-off` layers).
- **Adapter**: A concrete storage or runtime implementation behind a **seam** (e.g. `@poketeam/team-vault/browser`, `@poketeam/team-vault/sqlite`, `@poketeam/team-vault/memory`).
- **Cartridge**: A removable workspace package owning one cross-cutting job (`team-vault`, `events`, `flags`, `devtools`), backed by a core port and detachable via a `*-off` seam without breaking core planning.
- **Surface**: A runtime projection derived from one Effect `Schema` contract (`Browser RPC`, `HTTP/OpenAPI 3.1`, `CLI`, `MCP`, `Code Mode`, `WebMCP`).
- **Leverage**: Choosing the architectural change whose blast radius resolves multiple systemic issues at once (e.g. splitting public web surfaces from private device/operator vault adapters).
- **Locality**: Keeping related invariants together in one place (e.g. `validateTeamForGame` shared across machine, URL codec, server capabilities, and browser vault saves; one route/origin contract shared across dev, prerender, and production Node server).
