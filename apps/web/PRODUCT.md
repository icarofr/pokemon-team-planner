# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Pokémon players planning a 6-Pokémon playthrough squad for any mainline or spin-off Pokémon game (Generations I–IX, from Red/Blue through Scarlet & Violet and Legends: Z-A). Players browse eligible regional Pokédex entries, drag Pokémon into battle-party slots, toggle game-specific forms (Shiny, Gender differences, Gigantamax, Terastallize), check live defensive weaknesses and offensive STAB coverage, verify Hidden Move (HM) requirements, randomize balanced teams, share squads via URL hash, and save teams to their Team Vault.

## Product Purpose

Help trainers assemble a balanced, legal, enjoyable 6-Pokémon playthrough team in seconds without flipping between wikis, type-effectiveness spreadsheets, and HM tables. Success means a player can pick their game, drag or click six Pokémon into party order, immediately spot glaring team-wide weaknesses (e.g., 3+ members weak to Ground with no resist), confirm STAB super-effective coverage across all 15–18 types, and share or save the squad effortlessly.

## Positioning

A full-stack, schema-typed rebuild of the Pokémon Team Planner on Rat Stack (Effect 4, XState 6, Effect UI, Tailwind v4, Alchemy, removable cartridges) with local high-resolution Pokémon HOME renders (3,739 artwork assets), exact per-generation type charts (Gen 1, Gen 2–5, Gen 6+), 22 playable titles, 63 regional/DLC Pokédexes, tactile drag-and-drop party management, and durable Team Vault persistence—all powered by one typed capability core.

## Operating Context

Used on desktop and mobile browsers alongside a Nintendo Switch, 3DS, Game Boy Advance, or emulator during a playthrough or Nuzlocke prep session. Sessions combine rapid visual scanning of hundreds of Pokémon sprites, frequent clicking and drag-and-drop reordering across six party slots, quick filtering by type/evolution/version/generation/HM/silhouette, and glancing back and forth between the sticky team dock and the 18-type defensive/offensive matrix.

## Capabilities and Constraints

- **22 mainline & spin-off titles** grouped by generation, with per-game mechanics: Mega Evolution, Gigantamax, Terastallize, version exclusives, transfer-only entries, Hidden Moves (HMs), and miscellaneous alt forms (e.g., Sawsbuck seasons, Keldeo Resolute).
- **6-slot party dock** supporting drag-and-drop from Pokédex to specific slots, drag-and-drop slot reordering, drag-out removal onto a trash zone, keyboard left/right reordering and removal, and per-slot Shiny, Gender, and Tera type controls.
- **Live type & HM analysis** computing exact per-generation defensive weaknesses, resistances, immunities, net balance, defensive warnings, offensive STAB coverage score, and HM learners—with hover/focus spotlighting from any matchup tally back to the corresponding party member.
- **Multi-facet Pokédex filtering** by search text, include/exclude types, evolution stage, generation, version exclusivity, category tags, color, experience group, body silhouette, HM learnability, and miscellaneous forms.
- **Randomizer & Team Vault** with type-diversity toggle, instant hash-based share links (`/plan/<game>#<hash>`), and slide-over Team Vault drawer for saving, loading, and deleting squads.
- **Strict technical fence**: Effect UI (`effect/ui`, `effect/ui/html`, `effect/ui/kit`), Tailwind CSS v4, zero prose comments in `.ts` files, strict Oxlint/Ultracite rules (517 rules), `effect-tsgo`, `oxfmt`, and zero broken existing tests or accessible interaction paths.

## Brand Commitments

- **Name**: Pokémon Team Planner
- **Voice**: Direct, knowledgeable trainer language—never corporate SaaS jargon, never framework self-promotion in product chrome.
- **Confirmed anti-references**: Neither generic AI-slop (lavender-tinted chrome, neon pink glows, muddy gradients, emoji icons) nor sterile monochrome B2B SaaS minimalism devoid of Pokémon warmth, color, and tactile joy.
- **Official domain semantics**: The 18 Pokémon types are a universally recognized visual language; type colors must carry immediate visual recognition and WCAG AA readability rather than being stripped to monochrome dots.

## Evidence on Hand

- 3,739 real local assets in `apps/web/public/img/`: official Pokémon HOME renders (normal, shiny, female, Gigantamax, regional & misc forms), 22 official game logos (`/img/game/*.png`), 14 Pokédex body silhouettes (`/img/shape/*.png`), and unknown slot placeholder (`/img/pokemon/0000-000-uk-n.png`).
- Exact domain datasets in `packages/core/src/data/`: 22 games, 1,388 Pokémon forms, 63 Pokédexes, 50 version tables, and 3 generation type charts.

## Product Principles

1. **Party first, always visible**: The 6-slot team dock is the anchor of every planning decision; every Pokédex pick, drag, and hover analysis links straight back to those six slots.
2. **Type color is data, not decoration**: Pokémon types should read instantaneously by color + name + contrast, while chrome stays disciplined enough that sprites and matchups lead.
3. **Tactile hardware joy, zero latency**: Dragging, dropping, swapping, toggling Shiny/Tera, and randomizing should feel physically responsive like a Nintendo handheld/Switch menu—never sluggish or bloated with fake choreography.
4. **Accessible parity everywhere**: Full keyboard control, screen-reader announcements, WCAG AA contrast across light and dark themes, and reduced-motion respect.

## Accessibility & Inclusion

- WCAG AA contrast (≥4.5:1 body/small text, ≥3:1 large text and UI controls) in both light and dark modes, including every Pokémon type badge.
- Full keyboard parity for drag-and-drop actions (click-to-add/remove, left/right reorder buttons, visible focus rings).
- Respects `prefers-reduced-motion` without erasing state-change clarity, and gates pointer hover flourishes behind `@media (hover: hover) and (pointer: fine)`.
