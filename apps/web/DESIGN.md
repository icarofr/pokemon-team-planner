---
name: Pokémon Team Planner
description: Playthrough squad workbench pairing Pokémon HOME tactile clarity with live 18-type matchup telemetry.
colors:
  rail-crimson: "#b81b32"
  rail-crimson-dark: "#9b162a"
  canvas-daylight: "#eef3f8"
  canvas-midnight: "#0f141e"
  tray-daylight: "#e1e9f2"
  tray-midnight: "#0a0f17"
  surface-daylight: "#ffffff"
  surface-midnight: "#182132"
  ink-daylight: "#141c2b"
  ink-midnight: "#f2f5fb"
  cobalt-focus: "#1b54bf"
  cobalt-focus-dark: "#7ab0ff"
  shiny-gold: "#eab308"
  resist-emerald: "#0c7344"
  weak-crimson: "#bd1c31"
  immune-violet: "#4b2fb8"
typography:
  display:
    fontFamily: "Bricolage Grotesque, Figtree, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.025em"
  heading:
    fontFamily: "Bricolage Grotesque, Figtree, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.02em"
  card-title:
    fontFamily: "Bricolage Grotesque, Figtree, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 700
    lineHeight: 1.3
  body:
    fontFamily: "Figtree, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Figtree, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 600
    lineHeight: 1.2
  pill:
    fontFamily: "Figtree, sans-serif"
    fontSize: "0.6875rem"
    fontWeight: 600
    lineHeight: 1
  mono:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.3
rounded:
  card: "16px"
  slot: "12px"
  input: "12px"
  pill: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
components:
  header-rail:
    backgroundColor: "{colors.rail-crimson}"
    textColor: "#ffffff"
    height: "56px"
    padding: "0 24px"
  button-primary:
    backgroundColor: "{colors.rail-crimson}"
    textColor: "#ffffff"
    rounded: "{rounded.pill}"
    height: "36px"
    padding: "0 16px"
  slot-card:
    backgroundColor: "{colors.surface-daylight}"
    textColor: "{colors.ink-daylight}"
    rounded: "{rounded.slot}"
    padding: "12px"
  type-pill:
    rounded: "{rounded.pill}"
    padding: "4px 10px"
---

# Design System: Pokémon Team Planner

## Overview

**Creative North Star: "Pokémon HOME Hardware Workbench"**

Pokémon Team Planner is an Operate-mode playthrough workbench designed to feel like opening a crisp Nintendo Switch / Pokémon HOME utility beside your console. It deliberately rejects both generic AI-slop (muddy lavender chrome, glowing neon shadows, emoji controls) and sterile monochrome B2B SaaS minimalism (gray dot badges, flat graphite dashboards) by grounding the shell in iconic Pokéball Crimson and cool daylight-porcelain / midnight PokéNav navy surfaces while letting official Pokémon HOME renders and all 18 Pokémon type colors do real informational work.

**Key Characteristics:**

- Committed Pokéball Crimson top rail anchoring brand identity and single-point Team Vault access.
- Recessed 6-slot Party Tray lifting crisp Pokémon pedestals with subtle radial type-aura stages and a dedicated `"Lead"` battle-order badge on Slot 1.
- Unified 18-type Defense & STAB Matchup Table using real miniature Pokémon sprites (preserving Shiny/Gender/Form state) instead of cryptic symbol grids.
- Tactile, Emil Kowalski-calibrated motion: custom `ease-out` and iOS drawer curves, `:active` press scale (`0.97`), `@starting-style` interruptible popovers/drawers/toasts, and pointer-gated sprite lifts that never shift card hitboxes.

## Colors

Committed dual-theme palette engineered for ≥4.5:1 WCAG AA contrast across every text, rail, semantic, and 18-type badge pairing.

### Primary

- **Pokéball Crimson** (`#b81b32` light / `#9b162a` dark): Owns the 56px top navigation rail and primary action controls (`Randomize`, `Save to vault`).
- **PokéNav Cobalt** (`#1b54bf` light / `#7ab0ff` dark, paired with `#ffffff` / `#0b1629` ink): Owns keyboard focus rings, active drop-target rings, selected Pokédex cards, and active filter counts.

### Semantic & Domain Roles

- **Trainer Gold** (`#eab308` / `#fef2c7` light, `#ca8a04` / `#3a2c0c` dark): Active Shiny toggle and Tera crest highlight.
- **Resist Emerald** (`#0c7344` light / `#4ade9a` dark), **Weak Crimson** (`#bd1c31` light / `#ff8093` dark), **Immune Violet** (`#4b2fb8` light / `#c4b5fd` dark), **Coverage Gap Amber** (`#854a00` light / `#fcd34d` dark).
- **18 Pokémon Types**: Every type has dedicated `--type-<name>` and `--type-<name>-ink` pairs verified ≥4.5:1 (bright Electric `#f2c21a` uses `#141c2b` ink at 10.05:1; Ice `#5ac4b8` uses `#102424` ink at 7.71:1; zero `text-shadow` hacks).

### Neutral

- **Daylight Alabaster** (`#eef3f8` canvas, `#e1e9f2` recessed tray, `#ffffff` cards, `#141c2b` ink).
- **Midnight PokéNav Navy** (`#0f141e` canvas, `#0a0f17` recessed tray, `#182132` cards, `#f2f5fb` ink).

### Named Rules

- **The Type-Is-Data Rule.** Pokémon types always render in their authentic, contrast-verified type fill rather than monochrome placeholders.
- **The Dual-Theme Contrast Rule.** Every colored fill pairs with an explicit foreground ink token (`--on-cobalt`, `--type-<t>-ink`) rather than hardcoded white.

## Typography

**Display Font:** `Bricolage Grotesque` (600, 700) — warm, crisp geometric display character for page titles, game titles, section headers, and party Pokémon names. **Body & UI Font:** `Figtree` (400, 500, 600, 700) — high-clarity humanist geometric sans for buttons, filters, descriptions, and Pokédex entries. **Telemetry Mono:** `JetBrains Mono` (400, 500, 600) — strictly reserved for tabular numbers (`6/6`, `94%`, `+3`, `−2`, counts).

### Hierarchy

- **Display** (`Bricolage Grotesque`, 700, 30px / `1.875rem`, `-0.025em`): Game Picker page headline.
- **Heading** (`Bricolage Grotesque`, 700, 20px / `1.25rem`, `-0.02em`): Active game title in Party Deck.
- **Section Title** (`Bricolage Grotesque`, 700, 18px / `1.125rem`, `-0.015em`): Generation shelves, Type Matchups, Pokédex sections, Vault drawer title.
- **Body** (`Figtree`, 400–600, 14px / `0.875rem`, line-height 1.5, max measure 65ch).
- **Compact Labels & Pills** (`Figtree`, 600, 11px–13px, never below 11px).

## Layout

Desktop-first container capped at `1440px` with `16px` mobile / `24px` desktop horizontal gutters. The Party Deck sticks to the top on desktop (`>=1024px`) where all 6 slots sit in one horizontal row and scrolls naturally on smaller viewports so mobile users keep full viewport space for the Pokédex.

## Elevation & Depth

Elevation is declared once per surface: elevated cards (`--surface`) use subtle layered shadow (`--shadow-card`) on top of the canvas or recessed tray (`--tray-bg`) with no double border-under-shadow; flat hairline tables inside panels use `1px` dividers (`--rule`) with no nested card boxes. Floating overlays (Tera popover, Vault drawer, Toast) use `--shadow-floating`.

## Shapes

Cards use `16px` corners (`rounded-2xl`), nested party slots inside the `16px` tray use `12px` corners (`rounded-xl`), and interactive pills/toggles/badges use full pill radius (`9999px`). One-sided colored border bars are prohibited; active state uses full borders, rings, or soft radial sprite stages.

## Components

- **Crimson Header Rail**: Full-width 56px brand bar carrying two-tone Pokéball crest, `Games` / `API` links, and the single `Team Vault` pill.
- **6-Slot Party Deck**: Recessed tray holding 6 drag-and-drop pedestals with `Lead` / `2–6` party order badges, radial type-aura sprite stages, WCAG-AA type pills, and Shiny/Gender/Tera micro-toggles.
- **Unified Type Matchups Table**: Borderless 2-column hairline matrix (9 types per column) pairing each type pill, tabular net defense score, interactive miniature Pokémon renders (`−` weak, `+` resist, `0` immune), and aligned `STAB 2×` coverage column—hovering any sprite spotlights that slot in the Party Deck.
- **Segmented Dock Controls**: Compact recessed pill trays grouping `Randomize | Diverse` and `Analysis | Controls`.
- **Origin-Aware Tera Popover & Slide-Over Vault Drawer**: Interruptible CSS `@starting-style` entrances (`--ease-out` 160ms for popover anchored `top center`, `--ease-drawer` 320ms for Vault drawer with dismissible backdrop).

## Do's and Don'ts

### Do:

- **Do** keep `html` at default `16px` root size so every rem token stays above the 11px legibility floor.
- **Do** gate sprite hover lifts behind `@media (hover: hover) and (pointer: fine)` and animate only the child image so card hitboxes never shift.
- **Do** preserve opacity and color state transitions under `prefers-reduced-motion: reduce` while disabling spatial movement.

### Don't:

- **Don't** nest bordered cards inside cards; use hairline dividers and spacing inside panels.
- **Don't** replace Pokémon type pills with monochrome dots or use blurry `text-shadow` to fake badge contrast.
- **Don't** duplicate primary navigation CTAs (keep one `Team Vault` entry point in the top rail).
