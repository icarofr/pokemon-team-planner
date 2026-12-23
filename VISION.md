# Vision

Rebuild the mainline Pokémon Team Planner from first principles on **Rat Stack**:

1. **Zero DOM spaghetti.** Replace imperative template cloning and global mutation with Effect UI's schema-backed Model/Message/Command architecture, server rendering, hydration, and `effect/ui/kit` accessible primitives.
2. **One typed program, every surface.** Every team-planning operation—browsing games and Pokédexes, filtering Pokémon, analyzing defensive weaknesses & offensive STAB coverage, encoding shareable URLs, randomizing teams, and saving/loading teams—is defined once as an Effect Schema contract and projected to Browser RPC, WebMCP, REST/OpenAPI, CLI, MCP, and Code Mode.
3. **Removable cartridges.** Durable team persistence (`team-vault`), redacted analytics (`events`), typed feature flags (`flags`), spring physics (`motion`), and call inspection (`devtools`) each own their job, Layer, and Alchemy infrastructure declarations, and unplug cleanly without breaking unrelated packages.
4. **Flawless UI/UX.** Tactile drag-and-drop from Pokédex to team slots, drag-and-drop slot reordering, drag-out removal, keyboard/touch parity, full Pokémon HOME normal & shiny artwork, Terastallize & Gigantamax & gender controls, instant type/HM coverage matrices with hover highlighting, and light/dark system palettes with WCAG AA contrast.
5. **Enforceable fence.** Strict TypeScript 7, `@effect/tsgo`, Oxlint + Ultracite + anti-slop + boundary/pattern plugins, Oxfmt, varlock `.env.schema`, Lefthook, and property/model/scene tests keep every layer honest.
