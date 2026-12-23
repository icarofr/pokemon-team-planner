import type { GameSummaryValue } from "@poketeam/core/domain";
import { listAllGames, normalizeGameQuery } from "@poketeam/core/games";
import { Effect, Schema } from "effect";
import { Command, UiSchema } from "effect/ui";
import { Html, HtmlSubscription } from "effect/ui/html";

import { gameLogoDimensions } from "../../features/ui/game-theme.js";
import { pokeballCrest, searchIcon } from "../../features/ui/icons.js";
import { toRoman } from "../../features/ui/type-badge.js";
import { effectUiHandoff } from "../handoff.js";

export const gamePickerRootId = "poketeam-game-picker-ui";

export const gamePickerHandoffId = "poketeam-game-picker-handoff";

export const GamePickerProps = Schema.Struct({});

export const GamePickerHandoff = effectUiHandoff(GamePickerProps);

export const GamePickerModel = Schema.Struct({
  query: Schema.String,
});

export const GamePickerMessage = UiSchema.TaggedEnum({
  FocusedSearch: {},
  NoOp: {},
  UpdatedQuery: { value: Schema.String },
});

type PickerHtml = Html.H<typeof GamePickerMessage.Type>;

const FocusGameSearchCmd = Command.make(
  "game-picker/FocusSearch",
  { args: {} },
  () =>
    Effect.sync(() => {
      if ("document" in globalThis) {
        const input = document.querySelector<HTMLInputElement>("#game-search");

        input?.focus();
        input?.select();
      }

      return GamePickerMessage.NoOp();
    })
);

const mechanicChip = (
  h: PickerHtml,
  label: string,
  tone: "neutral" | "cobalt" | "crimson"
) => {
  let toneClass = "bg-surface-elevated text-secondary-foreground";

  if (tone === "cobalt") {
    toneClass = "bg-brand-soft text-brand-soft-foreground";
  } else if (tone === "crimson") {
    toneClass = "bg-accent-soft text-on-accent-soft";
  }

  return h.span
    .key(label)
    .class(
      "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold leading-tight",
      toneClass
    )
    .children(label);
};

const gameLinkCard = (
  h: PickerHtml,
  game: GameSummaryValue,
  eager: boolean
) => {
  const logoSize = gameLogoDimensions(game.slug);

  const chips: {
    readonly label: string;
    readonly tone: "neutral" | "cobalt" | "crimson";
  }[] = [{ label: `Gen ${toRoman(game.gen)}`, tone: "neutral" }];

  if (game.tera) {
    chips.push({ label: "Tera", tone: "cobalt" });
  }

  if (game.mega) {
    chips.push({ label: "Mega", tone: "crimson" });
  }

  if (game.gmax) {
    chips.push({ label: "G-Max", tone: "crimson" });
  }

  if (game.hms.length > 0) {
    chips.push({ label: `${game.hms.length} HMs`, tone: "neutral" });
  }

  return h.li.key(game.slug).children(
    h.a
      .attr("href", `/plan/${game.slug}`)
      .attr("aria-label", `Plan team for ${game.name}`)
      .class(
        "poketeam-dex-card group flex h-full w-full flex-col justify-between gap-4 rounded-2xl bg-surface p-4 text-left no-underline shadow-[var(--shadow-card)] hover:bg-surface"
      )
      .children(
        h.div
          .class(
            "poketeam-logo-stage flex h-28 w-full items-center justify-center rounded-xl p-3"
          )
          .children(
            h.img.attrs({
              alt: game.name,
              class: "poketeam-sprite-lift max-h-20 max-w-full object-contain",
              decoding: "async",
              fetchpriority: eager ? "high" : "auto",
              height: String(logoSize.height),
              loading: eager ? "eager" : "lazy",
              src: `/img/game/${game.slug}.png`,
              width: String(logoSize.width),
            })
          ),
        h.div
          .class("flex w-full flex-col gap-2")
          .children(
            h.span
              .class(
                "font-display text-[15px] font-bold leading-snug text-foreground group-hover:text-accent-text"
              )
              .children(game.name),
            h.div
              .class("flex flex-wrap items-center gap-1.5")
              .children(
                ...chips.map((chip) => mechanicChip(h, chip.label, chip.tone))
              )
          )
      )
  );
};

export const GamePickerApp = Html.component({
  message: GamePickerMessage,
  model: GamePickerModel,
  name: "GamePickerApp",
  props: GamePickerProps,
}).make({
  init: () => ({ query: "" }),
  subscriptions: () => [
    HtmlSubscription.shortcuts(
      [{ key: "/", message: GamePickerMessage.FocusedSearch() }],
      { preventDefault: true }
    ),
  ],
  update: {
    FocusedSearch: ($) => $.set($.model).run(FocusGameSearchCmd.make({})),
    NoOp: ($) => $.model,
    UpdatedQuery: ($, { value }) => $.evolve({ query: value }),
  },
  view: (h, model) => {
    const query = normalizeGameQuery(model.query);
    const allGames = listAllGames();

    const matching =
      query.length === 0
        ? allGames
        : allGames.filter(
            (game) =>
              normalizeGameQuery(game.name).includes(query) ||
              normalizeGameQuery(game.slug).includes(query) ||
              `gen ${game.gen}`.includes(query)
          );

    const byGen = new Map<number, GameSummaryValue[]>();

    for (const game of matching) {
      const group = byGen.get(game.gen);

      if (group === undefined) {
        byGen.set(game.gen, [game]);
      } else {
        group.push(game);
      }
    }

    const orderedGens = [...byGen.keys()].toSorted((a, b) => b - a);

    return h.div
      .attr("data-rail-theme", "crimson")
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
                      .children("API")
                  )
              )
          ),
        h.main.class("flex-1").children(
          h.section
            .attr("aria-label", "Choose a Pokémon game")
            .class(
              "mx-auto flex w-full max-w-[1440px] flex-col gap-8 px-4 py-8 sm:px-6"
            )
            .children(
              h.div
                .class(
                  "flex flex-col gap-4 border-b border-rule pb-6 sm:flex-row sm:items-end sm:justify-between"
                )
                .children(
                  h.div
                    .class("flex flex-col gap-1.5")
                    .children(
                      h.h1
                        .class(
                          "font-display text-3xl font-bold tracking-[-0.025em] text-foreground"
                        )
                        .children("Select a game"),
                      h.p
                        .class("max-w-[65ch] text-sm text-secondary-foreground")
                        .children(
                          "Choose any mainline or spin-off title to assemble a six-Pokémon playthrough squad with live defensive balance and STAB coverage."
                        )
                    ),
                  h.div
                    .class("relative flex w-full max-w-xs items-center")
                    .children(
                      h.label
                        .attrs({ class: "sr-only", for: "game-search" })
                        .children("Search games"),
                      h.span
                        .class(
                          "pointer-events-none absolute left-3.5 inline-flex text-muted-foreground"
                        )
                        .children(searchIcon(h, "h-4 w-4")),
                      h.input
                        .attrs({
                          class:
                            "h-10 w-full rounded-full border border-rule bg-surface pr-10 pl-10 text-sm text-foreground placeholder:text-muted-foreground hover:border-rule-strong",
                          id: "game-search",
                          placeholder: "Search games",
                          type: "search",
                        })
                        .value(model.query)
                        .on("input", ({ value }) =>
                          GamePickerMessage.UpdatedQuery({ value })
                        ),
                      model.query.length === 0
                        ? h.kbd
                            .attr("aria-hidden", "true")
                            .class(
                              "pointer-events-none absolute right-3 hidden h-5 min-w-5 items-center justify-center rounded-md border border-rule bg-surface-elevated px-1.5 font-mono text-[11px] font-semibold text-muted-foreground sm:inline-flex"
                            )
                            .children("/")
                        : false
                    )
                ),
              matching.length === 0
                ? h.div
                    .class(
                      "flex flex-col items-center gap-3 rounded-2xl bg-surface p-12 text-center shadow-[var(--shadow-card)]"
                    )
                    .children(
                      h.p
                        .class("text-sm font-medium text-secondary-foreground")
                        .children("No games match that search"),
                      h.button
                        .attr("type", "button")
                        .class(
                          "poketeam-control inline-flex h-9 cursor-pointer items-center rounded-full border border-rule bg-surface-elevated px-4 text-[13px] font-semibold text-foreground hover:border-rule-strong"
                        )
                        .on(
                          "click",
                          GamePickerMessage.UpdatedQuery({ value: "" })
                        )
                        .children("Show all games")
                    )
                : h.div.class("flex flex-col gap-10").children(
                    ...orderedGens.map((gen, genIndex) => {
                      const games = byGen.get(gen) ?? [];

                      const countLabel =
                        games.length === 1
                          ? "1 title"
                          : `${games.length} titles`;

                      return h.section
                        .key(`gen-${gen}`)
                        .class("flex flex-col gap-4")
                        .children(
                          h.div
                            .class("flex items-baseline justify-between gap-3")
                            .children(
                              h.h2
                                .class(
                                  "font-display text-lg font-bold tracking-[-0.015em] text-foreground"
                                )
                                .children(`Generation ${toRoman(gen)}`),
                              h.span
                                .class(
                                  "font-mono text-xs font-medium tabular-nums text-muted-foreground"
                                )
                                .children(countLabel)
                            ),
                          h.ol
                            .class(
                              "grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4"
                            )
                            .children(
                              ...games.map((game) =>
                                gameLinkCard(h, game, genIndex === 0)
                              )
                            )
                        );
                    })
                  )
            )
        ),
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
  },
});
