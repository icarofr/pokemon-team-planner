import type {
  DexSectionValue,
  PokemonCardValue,
} from "@poketeam/core/planner-client";
import type { Html } from "effect/ui/html";

import { PlannerMessage } from "../client/planner/message.js";
import type { PlannerMessageValue } from "../client/planner/message.js";
import { DragSource } from "../client/planner/model.js";
import type { PlannerModelValue } from "../client/planner/model.js";
import {
  DEX_EXPAND_STEP,
  sectionLimitFor,
} from "../client/planner/transitions.js";
import { DEX_DRAG_MIME } from "./slot-card-view.js";
import { checkIcon } from "./ui/icons.js";
import { typeColorVar, typePill } from "./ui/type-badge.js";

type PlannerHtml = Html.H<PlannerMessageValue>;

const dexCard = (
  h: PlannerHtml,
  card: PokemonCardValue,
  picked: boolean,
  model: PlannerModelValue
) => {
  const isDragging = DragSource.match(model.dragSource, {
    DexCard: (src) => src.slug === card.slug,
    None: () => false,
    TeamSlot: () => false,
  });

  const primaryType = card.types[0] ?? "normal";

  return h.li.key(card.slug).children(
    h.button
      .attr("type", "button")
      .attr(
        "aria-label",
        picked ? `Remove ${card.name} from team` : `Add ${card.name} to team`
      )
      .attr("aria-pressed", picked ? "true" : "false")
      .attr("data-dragging", isDragging ? "true" : "false")
      .attr("data-picked", picked ? "true" : "false")
      .attr("data-slug", card.slug)
      .draggable({ [DEX_DRAG_MIME]: card.slug }, { effectAllowed: "copyMove" })
      .on("dragstart", PlannerMessage.StartedDexDrag({ slug: card.slug }))
      .on("dragend", PlannerMessage.EndedDrag())
      .on("click", PlannerMessage.PickedPokemon({ slug: card.slug }))
      .class(
        "poketeam-dex-card relative flex h-full w-full cursor-grab flex-col items-center gap-2 rounded-2xl p-3 text-center shadow-[var(--shadow-card)] active:cursor-grabbing",
        picked ? "bg-brand-soft/45 ring-2 ring-cobalt" : "bg-surface"
      )
      .children(
        picked
          ? h.span
              .attr("aria-hidden", "true")
              .class(
                "absolute top-2.5 right-2.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-cobalt text-on-cobalt"
              )
              .children(checkIcon(h, "h-3 w-3"))
          : false,
        h.div
          .class(
            "flex h-[72px] w-[72px] items-center justify-center rounded-full"
          )
          .style({
            backgroundImage: `radial-gradient(circle at 50% 50%, color-mix(in srgb, ${typeColorVar(primaryType)} 18%, transparent) 0%, transparent 72%)`,
          })
          .children(
            h.img.attrs({
              alt: card.name,
              class: "poketeam-sprite-lift h-16 w-16 object-contain",
              decoding: "async",
              height: "64",
              loading: "lazy",
              src: card.spritePath,
              width: "64",
            })
          ),
        h.div
          .class("flex w-full flex-col items-center gap-0.5")
          .children(
            h.span
              .class("text-[13px] font-bold leading-tight text-foreground")
              .children(card.name),
            card.formName === undefined
              ? false
              : h.span
                  .class(
                    "text-xs font-medium leading-tight text-muted-foreground"
                  )
                  .children(card.formName)
          ),
        h.div
          .class(
            "mt-auto flex w-full flex-wrap items-center justify-center gap-1 pt-1"
          )
          .children(...card.types.map((t) => typePill(h, t, true)))
      )
  );
};

export const pokedexView = (
  h: PlannerHtml,
  sections: readonly DexSectionValue[],
  pickedSlugs: ReadonlySet<string>,
  model: PlannerModelValue
) => {
  if (sections.length === 0) {
    return h.section
      .attr("aria-label", "Pokédex results")
      .class("mx-auto my-8 w-full max-w-[1440px] px-4 sm:px-6")
      .children(
        h.div
          .class(
            "flex flex-col items-center gap-4 rounded-2xl bg-surface p-12 text-center shadow-[var(--shadow-card)]"
          )
          .children(
            h.p
              .class("text-sm font-medium text-secondary-foreground")
              .children("No Pokémon match these filters"),
            h.button
              .attr("type", "button")
              .class(
                "poketeam-control inline-flex h-9 cursor-pointer items-center rounded-full bg-accent px-4 text-[13px] font-semibold text-on-accent hover:bg-accent-hover"
              )
              .on("click", PlannerMessage.ClearedFilters())
              .children("Reset filters")
          )
      );
  }

  return h.section
    .attr("aria-label", "Available Pokémon by Pokédex")
    .class(
      "mx-auto mt-5 mb-12 flex w-full max-w-[1440px] flex-col gap-8 px-4 sm:px-6"
    )
    .children(
      sections.length > 1
        ? h.nav
            .attr("aria-label", "Jump to Pokédex section")
            .class("flex flex-wrap items-center gap-2")
            .children(
              ...sections.map((section) =>
                h.button
                  .key(`jump-${section.slug}`)
                  .attr("type", "button")
                  .class(
                    "poketeam-control inline-flex h-8 cursor-pointer items-center gap-2 rounded-full border border-rule bg-surface px-3 text-xs font-semibold text-secondary-foreground hover:border-rule-strong hover:text-foreground"
                  )
                  .on(
                    "click",
                    PlannerMessage.JumpedToDexSection({ slug: section.slug })
                  )
                  .children(
                    section.name,
                    h.span
                      .class(
                        "font-mono text-xs tabular-nums text-muted-foreground"
                      )
                      .children(String(section.entries.length))
                  )
              )
            )
        : false,
      ...sections.map((section, sectionIndex) => {
        const limit = sectionLimitFor(
          model.dexVisibleLimits,
          section.slug,
          sectionIndex
        );

        const visibleEntries =
          section.entries.length > limit
            ? section.entries.slice(0, limit)
            : section.entries;

        const remaining = section.entries.length - visibleEntries.length;

        return h.section
          .key(section.slug)
          .attr("id", `dex-${section.slug}`)
          .class("flex scroll-mt-96 flex-col gap-4")
          .children(
            h.div
              .class("flex items-baseline justify-between gap-3")
              .children(
                h.h2
                  .class(
                    "font-display text-lg font-bold tracking-[-0.015em] text-foreground"
                  )
                  .children(section.name),
                h.span
                  .class(
                    "font-mono text-xs font-semibold tabular-nums text-muted-foreground"
                  )
                  .children(`${section.entries.length} Pokémon`)
              ),
            h.ol
              .class(
                "grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8"
              )
              .children(
                ...visibleEntries.map((card) =>
                  dexCard(h, card, pickedSlugs.has(card.slug), model)
                )
              ),
            remaining > 0
              ? h.div
                  .attrs({
                    class: "flex justify-center pt-1",
                    "data-dex-sentinel": section.slug,
                  })
                  .children(
                    h.button
                      .attr("type", "button")
                      .class(
                        "poketeam-control inline-flex h-9 cursor-pointer items-center rounded-full border border-rule bg-surface px-4 text-xs font-semibold text-secondary-foreground hover:border-rule-strong hover:text-foreground"
                      )
                      .on(
                        "click",
                        PlannerMessage.ExpandedDexSection({
                          slug: section.slug,
                          step: DEX_EXPAND_STEP,
                        })
                      )
                      .children(
                        `Show ${Math.min(remaining, DEX_EXPAND_STEP)} more (${remaining} remaining)`
                      )
                  )
              : false
          );
      })
    );
};
