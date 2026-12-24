import { getTypeChartForGeneration } from "@poketeam/core/planner-client";
import type {
  GameSummaryValue,
  PokemonTypeNameValue,
} from "@poketeam/core/planner-client";
import type { Html } from "effect/ui/html";

import { PlannerMessage } from "../client/planner/message.js";
import type { PlannerMessageValue } from "../client/planner/message.js";
import { closeIcon } from "./ui/icons.js";
import { capitalizeLabel, typeColorVar, typeInkVar } from "./ui/type-badge.js";

type PlannerHtml = Html.H<PlannerMessageValue>;

const popoverAnchorClasses = (slotIndex: number): string => {
  const mobileSide = slotIndex % 2 === 0 ? "left-0" : "right-0";

  const desktopSide =
    slotIndex < 3 ? "lg:right-auto lg:left-0" : "lg:right-0 lg:left-auto";

  return `${mobileSide} ${desktopSide}`;
};

export const teraPopoverView = (
  h: PlannerHtml,
  game: GameSummaryValue,
  slotIndex: number,
  activeTera?: PokemonTypeNameValue
) => {
  const chart = getTypeChartForGeneration(game.gen);

  return h.div.class("contents").children(
    h.button
      .attr("type", "button")
      .attr("aria-label", "Dismiss Tera type picker")
      .class("fixed inset-0 z-30 cursor-default bg-transparent")
      .on("click", PlannerMessage.ClosedTeraPicker()),
    h.div
      .attrs({
        "aria-label": `Select Tera type for slot ${slotIndex + 1}`,
        class: `poketeam-popover absolute top-full z-40 mt-2 w-64 rounded-2xl border border-rule bg-surface p-3 shadow-[var(--shadow-floating)] sm:w-72 ${popoverAnchorClasses(slotIndex)}`,
        role: "dialog",
      })
      .children(
        h.div.class("mb-2.5 flex items-center justify-between gap-2").children(
          h.span
            .class("text-xs font-bold text-foreground")
            .children("Tera type"),
          h.div.class("flex items-center gap-1").children(
            h.button
              .attr("type", "button")
              .class(
                "poketeam-control cursor-pointer rounded-full px-2 py-0.5 text-xs font-semibold text-accent-text hover:bg-accent-soft"
              )
              .on(
                "click",
                PlannerMessage.SelectedTeraType({ slotIndex, teraType: null })
              )
              .children("Reset"),
            h.button
              .attr("type", "button")
              .attr("aria-label", "Close Tera picker")
              .class(
                "poketeam-control inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-surface-elevated hover:text-foreground"
              )
              .on("click", PlannerMessage.ClosedTeraPicker())
              .children(closeIcon(h, "h-3.5 w-3.5"))
          )
        ),
        h.div.class("grid grid-cols-3 gap-1.5").children(
          ...chart.orderedTypes.map((typeName) =>
            h.button
              .key(typeName)
              .attr("type", "button")
              .class(
                "poketeam-control cursor-pointer rounded-full px-2 py-1.5 text-[11px] font-semibold leading-none whitespace-nowrap",
                activeTera === typeName &&
                  "ring-2 ring-cobalt ring-offset-2 ring-offset-surface"
              )
              .style({
                backgroundColor: typeColorVar(typeName),
                color: typeInkVar(typeName),
              })
              .on(
                "click",
                PlannerMessage.SelectedTeraType({
                  slotIndex,
                  teraType: typeName,
                })
              )
              .children(capitalizeLabel(typeName))
          )
        )
      )
  );
};
