import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

import type { GameRailTheme } from "./ui/game-theme.js";
import { pokeballCrest } from "./ui/icons.js";

export interface PageShellOptions<Msg> {
  readonly headerActions?: readonly View.Input<Msg>[];
  readonly main: View.Input<Msg>;
  readonly overlay?: View.Input<Msg>;
  readonly railTheme: GameRailTheme;
  readonly toast?: View.Input<Msg>;
}

export const pageShellView = <Msg>(
  h: Html.H<Msg>,
  options: PageShellOptions<Msg>
) =>
  h.div
    .attr("data-rail-theme", options.railTheme)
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
                    .attrs({ href: "/docs", rel: "external" })
                    .class(
                      "poketeam-control hidden h-8 items-center rounded-full px-3 text-[13px] font-semibold text-rail-ink-muted no-underline hover:bg-rail-hover hover:text-rail-ink sm:inline-flex"
                    )
                    .children("API"),
                  ...(options.headerActions ?? [])
                )
            )
        ),
      options.toast ?? false,
      h.main.class("flex-1").children(options.main),
      options.overlay ?? false,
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
