import {
  getFixedTeraType,
  getTypeChartForGeneration,
} from "@poketeam/core/planner-client";
import type {
  GameSummaryValue,
  PokemonCardValue,
  TeamMemberSpecValue,
} from "@poketeam/core/planner-client";
import type { Html } from "effect/ui/html";
import { Popover } from "effect/ui/kit";

import { PlannerMessage } from "../client/planner/message.js";
import type { PlannerMessageValue } from "../client/planner/message.js";
import { closeIcon, teraPrismIcon } from "./ui/icons.js";
import { Toggle } from "./ui/toggle.js";
import { capitalizeLabel, typeColorVar, typeInkVar } from "./ui/type-badge.js";

type PlannerHtml = Html.H<PlannerMessageValue>;

export const teraPickerControl = (
  h: PlannerHtml,
  game: GameSummaryValue,
  card: PokemonCardValue,
  member: TeamMemberSpecValue,
  slotIndex: number,
  isOpen: boolean
) => {
  const fixedTera = getFixedTeraType(member.slug);

  if (fixedTera !== undefined) {
    return Toggle(h, {
      class: "h-7 gap-1 px-2.5 text-[11px]",
      element: h.button.attr("aria-label", `Toggle Tera type for ${card.name}`),
      onToggle: () => PlannerMessage.OpenedTeraPicker({ slotIndex }),
      props: { pressed: member.teraType !== undefined },
    }).children(
      teraPrismIcon(h, "h-3 w-3"),
      member.teraType === undefined ? "Tera" : capitalizeLabel(member.teraType)
    );
  }

  const chart = getTypeChartForGeneration(game.gen);

  return Popover(h, {
    key: `tera-${slotIndex}`,
    onEmit: {
      RequestedClose: () => PlannerMessage.ClosedTeraPicker(),
      RequestedOpen: () => PlannerMessage.OpenedTeraPicker({ slotIndex }),
      Settled: () => PlannerMessage.NoOp(),
    },
    props: {
      align: slotIndex < 3 ? "start" : "end",
      open: isOpen,
      side: "bottom",
      sideOffset: 8,
    },
    view: (popover) =>
      h.div.class("inline-flex").children(
        popover
          .trigger({
            element: h.button
              .attr("aria-label", `Choose Tera type for ${card.name}`)
              .class(
                "poketeam-control inline-flex h-7 min-w-9 shrink-0 cursor-pointer items-center justify-center gap-1 rounded-full border px-2.5 text-[11px] font-semibold whitespace-nowrap select-none",
                member.teraType === undefined
                  ? "border-rule bg-surface text-secondary-foreground hover:border-rule-strong hover:bg-surface-elevated hover:text-foreground"
                  : "border-cobalt bg-brand-soft text-brand-soft-foreground"
              ),
          })
          .children(
            teraPrismIcon(h, "h-3 w-3"),
            member.teraType === undefined
              ? "Tera"
              : capitalizeLabel(member.teraType)
          ),
        popover.portal(h.div)?.children(
          popover.positioner(h.div.class("z-40")).children(
            popover
              .popup(
                h.div.class(
                  "poketeam-popover w-64 rounded-2xl border border-rule bg-surface p-3 shadow-[var(--shadow-floating)] sm:w-72"
                )
              )
              .children(
                h.div
                  .class("mb-2.5 flex items-center justify-between gap-2")
                  .children(
                    popover
                      .title(h.h3.class("text-xs font-bold text-foreground"))
                      .children("Tera type"),
                    h.div.class("flex items-center gap-1").children(
                      h.button
                        .attr("type", "button")
                        .class(
                          "poketeam-control cursor-pointer rounded-full px-2 py-0.5 text-xs font-semibold text-accent-text hover:bg-accent-soft"
                        )
                        .on(
                          "click",
                          PlannerMessage.SelectedTeraType({
                            slotIndex,
                            teraType: null,
                          })
                        )
                        .children("Reset"),
                      popover
                        .close(
                          h.button
                            .attr("aria-label", "Close Tera picker")
                            .class(
                              "poketeam-control inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-surface-elevated hover:text-foreground"
                            )
                        )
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
                        member.teraType === typeName &&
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
          )
        )
      ),
  });
};
