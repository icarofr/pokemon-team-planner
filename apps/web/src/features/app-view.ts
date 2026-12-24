import { getDexSectionsForGame, getGameSummary } from "@poketeam/core/domain";
import type { Html } from "effect/ui/html";

import { selectFilteredDex } from "../client/planner/derived.js";
import { PlannerMessage } from "../client/planner/message.js";
import type { PlannerMessageValue } from "../client/planner/message.js";
import { compactMembersFromSlots } from "../client/planner/model.js";
import type { PlannerModelValue } from "../client/planner/model.js";
import { analysisView } from "./analysis-view.js";
import { filtersView } from "./filters-view.js";
import { pokedexView } from "./pokedex-view.js";
import { teamDockView } from "./team-dock-view.js";
import { railThemeForGame } from "./ui/game-theme.js";
import { closeIcon, pokeballCrest, vaultIcon } from "./ui/icons.js";
import { vaultDrawerView } from "./vault-drawer-view.js";

type PlannerHtml = Html.H<PlannerMessageValue>;

const plannerWorkspaceView = (h: PlannerHtml, model: PlannerModelValue) => {
  const game = getGameSummary(model.gameSlug);
  const allSections = getDexSectionsForGame(model.gameSlug);

  if (game === undefined || allSections === undefined) {
    return h.section
      .class("mx-auto my-12 w-full max-w-lg px-4 text-center")
      .children(
        h.div
          .class(
            "flex flex-col items-center gap-4 rounded-2xl bg-surface p-8 shadow-[var(--shadow-card)]"
          )
          .children(
            h.h1
              .class("font-display text-xl font-bold text-foreground")
              .children("Unknown game"),
            h.a
              .attr("href", "/")
              .class(
                "poketeam-control inline-flex h-9 items-center rounded-full bg-accent px-4 text-sm font-semibold text-on-accent no-underline hover:bg-accent-hover"
              )
              .children("Choose a game")
          )
      );
  }

  const members = compactMembersFromSlots(model.slots);
  const pickedSlugs = new Set(members.map((m) => m.slug));

  const { sections: filteredSections, shownCount } = selectFilteredDex(
    allSections,
    game,
    model
  );

  return h.div
    .class("flex flex-col")
    .children(
      teamDockView(h, game, model),
      analysisView(h, game, model),
      filtersView(h, game, model, shownCount),
      pokedexView(h, filteredSections, pickedSlugs, model)
    );
};

export const appView = (h: PlannerHtml, model: PlannerModelValue) => {
  const railTheme = railThemeForGame(model.gameSlug);

  return h.div
    .attr("data-rail-theme", railTheme)
    .class("flex min-h-screen flex-col bg-bg text-foreground")
    .children(
      h.header
        .class(
          "poketeam-rail border-b border-rail-border bg-rail text-rail-ink"
        )
        .children(
          h.div
            .class(
              "mx-auto flex h-14 w-full max-w-[1440px] items-center justify-between gap-2 px-4 sm:gap-4 sm:px-6"
            )
            .children(
              h.a
                .attr("href", "/")
                .class(
                  "poketeam-control flex shrink-0 items-center gap-1.5 rounded-full py-1 font-display text-[13px] font-bold whitespace-nowrap tracking-[-0.02em] text-rail-ink no-underline sm:gap-2.5 sm:text-base"
                )
                .children(
                  pokeballCrest(h, "h-5 w-5 shrink-0 sm:h-6 sm:w-6"),
                  "Pokémon Team Planner"
                ),
              h.nav
                .attr("aria-label", "Primary navigation")
                .class("flex shrink-0 items-center gap-1 sm:gap-1.5")
                .children(
                  h.a
                    .attr("href", "/")
                    .class(
                      "poketeam-control inline-flex h-8 items-center rounded-full px-2 text-xs font-semibold text-rail-ink-muted no-underline hover:bg-rail-hover hover:text-rail-ink sm:px-3 sm:text-[13px]"
                    )
                    .children("Games"),
                  h.a
                    .attr("href", "/docs")
                    .class(
                      "poketeam-control hidden h-8 items-center rounded-full px-3 text-[13px] font-semibold text-rail-ink-muted no-underline hover:bg-rail-hover hover:text-rail-ink sm:inline-flex"
                    )
                    .children("API"),
                  h.button
                    .attr("type", "button")
                    .class(
                      "poketeam-control inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-white/25 bg-black/20 px-2.5 text-xs font-semibold whitespace-nowrap text-rail-ink hover:bg-black/30 sm:px-3.5 sm:text-[13px]"
                    )
                    .on("click", PlannerMessage.OpenedVault())
                    .children(vaultIcon(h, "h-3.5 w-3.5"), "Team Vault")
                )
            )
        ),
      model.toast === null
        ? false
        : h.div
            .key(`toast-${model.toastId}`)
            .attrs({
              "aria-live": "polite",
              class:
                "poketeam-toast fixed right-5 bottom-5 z-50 flex items-center gap-3 rounded-2xl bg-surface px-4 py-3 text-[13px] font-semibold text-foreground shadow-[var(--shadow-floating)]",
              role: "status",
            })
            .children(
              h.span(model.toast),
              model.toastUndoable && model.previousSlots !== null
                ? h.button
                    .attr("type", "button")
                    .class(
                      "poketeam-control inline-flex h-7 cursor-pointer items-center rounded-full bg-brand-soft px-3 text-xs font-semibold text-brand-soft-foreground hover:opacity-90"
                    )
                    .on("click", PlannerMessage.UndidSlots())
                    .children("Undo")
                : false,
              h.button
                .attr("type", "button")
                .attr("aria-label", "Dismiss notification")
                .class(
                  "poketeam-control inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-surface-elevated hover:text-foreground"
                )
                .on("click", PlannerMessage.ClearedToast())
                .children(closeIcon(h, "h-3.5 w-3.5"))
            ),
      h.main.class("flex-1").children(plannerWorkspaceView(h, model)),
      vaultDrawerView(h, model),
      h.footer
        .class(
          "border-t border-rule bg-surface py-6 text-center text-xs text-muted-foreground"
        )
        .children(
          h.p(
            "Pokémon and Pokémon character names are trademarks of Nintendo / Creatures Inc. / GAME FREAK inc."
          )
        )
    );
};
