import type {
  GameSummaryValue,
  TeamMemberSpecValue,
} from "@poketeam/core/planner-client";
import type { Html } from "effect/ui/html";

import { PlannerMessage } from "../client/planner/message.js";
import type { PlannerMessageValue } from "../client/planner/message.js";
import {
  compactMembersFromSlots,
  DragSource,
} from "../client/planner/model.js";
import type { PlannerModelValue } from "../client/planner/model.js";
import { SLOT_DRAG_MIME, slotCardView } from "./slot-card-view.js";
import { gameLogoDimensions } from "./ui/game-theme.js";
import { linkIcon, shuffleIcon, trashIcon } from "./ui/icons.js";
import { Toggle } from "./ui/toggle.js";

export { DEX_DRAG_MIME, SLOT_DRAG_MIME } from "./slot-card-view.js";

type PlannerHtml = Html.H<PlannerMessageValue>;

const PARTY_PIP_IDS = [
  "slot-0",
  "slot-1",
  "slot-2",
  "slot-3",
  "slot-4",
  "slot-5",
] as const;

const partyPips = (
  h: PlannerHtml,
  slots: readonly (TeamMemberSpecValue | null)[]
) =>
  h.div
    .attr("aria-hidden", "true")
    .class("hidden items-center gap-1 sm:flex")
    .children(
      ...PARTY_PIP_IDS.map((pipId, index) =>
        h.span
          .key(pipId)
          .class(
            "h-2 w-2 rounded-full transition-colors duration-150",
            slots[index] === null || slots[index] === undefined
              ? "bg-rule-strong"
              : "bg-accent"
          )
      )
    );

export const teamDockView = (
  h: PlannerHtml,
  game: GameSummaryValue,
  model: PlannerModelValue
) => {
  const members = compactMembersFromSlots(model.slots);
  const logoSize = gameLogoDimensions(game.slug);

  const dragActive = DragSource.match(model.dragSource, {
    DexCard: () => true,
    None: () => false,
    TeamSlot: () => true,
  });

  const draggingTeamSlot = DragSource.match(model.dragSource, {
    DexCard: () => false,
    None: () => false,
    TeamSlot: () => true,
  });

  return h.section
    .attrs({
      "aria-label": "Your Pokémon team",
      "data-drag-active": dragActive ? "true" : "false",
      "data-team-dock": "true",
    })
    .class(
      "poketeam-dock-sticky relative border-b border-rule bg-bg/95 backdrop-blur-md"
    )
    .children(
      h.div
        .class(
          "relative mx-auto flex w-full max-w-[1440px] flex-col gap-2.5 px-4 py-3 sm:px-6"
        )
        .children(
          h.div
            .class("flex flex-wrap items-center justify-between gap-2.5")
            .children(
              h.div.class("flex items-center gap-3").children(
                h.img.attrs({
                  alt: game.name,
                  class: "h-9 w-auto max-w-32 object-contain",
                  decoding: "async",
                  fetchpriority: "high",
                  height: String(logoSize.height),
                  src: `/img/game/${game.slug}.png`,
                  width: String(logoSize.width),
                }),
                h.div
                  .class("flex flex-col gap-0.5")
                  .children(
                    h.h1
                      .class(
                        "font-display text-lg font-bold tracking-[-0.02em] leading-tight text-foreground sm:text-xl"
                      )
                      .children(game.name),
                    h.div
                      .class("flex items-center gap-2")
                      .children(
                        partyPips(h, model.slots),
                        h.span
                          .class(
                            "font-mono text-xs font-semibold tabular-nums text-muted-foreground"
                          )
                          .children(`${members.length}/6 in party`)
                      )
                  )
              ),
              h.div.class("flex flex-wrap items-center gap-2").children(
                h.div
                  .class(
                    "inline-flex items-center gap-1 rounded-full bg-tray p-1"
                  )
                  .children(
                    h.button
                      .attr("type", "button")
                      .class(
                        "poketeam-control inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-accent px-3.5 text-[13px] font-semibold text-on-accent hover:bg-accent-hover"
                      )
                      .on("click", PlannerMessage.RequestedRandomize())
                      .children(shuffleIcon(h, "h-3.5 w-3.5"), "Randomize"),
                    Toggle(h, {
                      class:
                        "h-8 border-transparent bg-transparent px-3 text-[13px] hover:bg-surface/60 data-[pressed]:border-transparent data-[pressed]:bg-surface data-[pressed]:text-foreground data-[pressed]:shadow-xs",
                      onToggle: () => PlannerMessage.ToggledDiversityMode(),
                      props: { pressed: model.preferTypeDiversity },
                    }).children("Diverse")
                  ),
                h.div
                  .class(
                    "inline-flex items-center gap-1 rounded-full bg-tray p-1"
                  )
                  .children(
                    Toggle(h, {
                      class:
                        "h-8 border-transparent bg-transparent px-3 text-[13px] hover:bg-surface/60 data-[pressed]:border-transparent data-[pressed]:bg-surface data-[pressed]:text-foreground data-[pressed]:shadow-xs",
                      onToggle: () => PlannerMessage.ToggledAnalysis(),
                      props: { pressed: model.analysisOpen },
                    }).children("Analysis"),
                    Toggle(h, {
                      class:
                        "h-8 border-transparent bg-transparent px-3 text-[13px] hover:bg-surface/60 data-[pressed]:border-transparent data-[pressed]:bg-surface data-[pressed]:text-foreground data-[pressed]:shadow-xs",
                      onToggle: () => PlannerMessage.ToggledTogglesBar(),
                      props: { pressed: model.togglesVisible },
                    }).children("Controls")
                  ),
                h.button
                  .attr("type", "button")
                  .class(
                    "poketeam-control inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-rule bg-surface px-3.5 text-[13px] font-semibold text-foreground hover:border-rule-strong hover:bg-surface-elevated"
                  )
                  .on("click", PlannerMessage.RequestedCopyShareLink())
                  .children(linkIcon(h, "h-3.5 w-3.5"), "Share"),
                members.length > 0
                  ? h.button
                      .attr("type", "button")
                      .class(
                        "poketeam-control inline-flex h-9 cursor-pointer items-center rounded-full px-3 text-[13px] font-semibold text-negative hover:bg-negative-soft"
                      )
                      .on("click", PlannerMessage.ClearedTeam())
                      .children("Clear")
                  : false
              )
            ),
          h.ol
            .class(
              "grid grid-cols-2 gap-2.5 rounded-2xl bg-tray p-2.5 sm:grid-cols-3 lg:grid-cols-6"
            )
            .children(
              ...model.slots.map((member, index) =>
                slotCardView(h, game, model, index, member)
              )
            ),
          draggingTeamSlot
            ? h.div
                .attrs({
                  "aria-label": "Drop here to remove Pokémon from team",
                  "data-drop-active": model.hoverTrash ? "true" : "false",
                })
                .class(
                  "poketeam-drop-trash absolute inset-x-4 top-full z-30 mt-1.5 flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-negative/60 bg-negative-soft py-2.5 text-xs font-semibold text-on-negative-soft shadow-[var(--shadow-floating)] sm:inset-x-6"
                )
                .dropTarget({
                  accepts: [SLOT_DRAG_MIME],
                  dropEffect: "move",
                })
                .on("dragenter", PlannerMessage.EnteredTrashDropTarget())
                .on("dragleave", PlannerMessage.LeftTrashDropTarget())
                .on("drop", ({ data }) => {
                  const rawIndex = data[SLOT_DRAG_MIME];

                  if (rawIndex !== undefined && /^\d+$/u.test(rawIndex)) {
                    return PlannerMessage.DroppedSlotOnTrash({
                      slotIndex: Math.trunc(Number(rawIndex)),
                    });
                  }

                  return PlannerMessage.NoOp();
                })
                .children(
                  trashIcon(h, "h-4 w-4"),
                  "Drop slot here to remove from party"
                )
            : false
        )
    );
};
