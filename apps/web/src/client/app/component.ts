import {
  getDexSectionsForGame,
  getGameSummary,
} from "@poketeam/core/planner-client";
import type { GameSummaryValue } from "@poketeam/core/planner-client";
import { Effect, Schema } from "effect";
import { Command, Head, Router, UiSchema } from "effect/ui";
import type { View } from "effect/ui";
import { Html } from "effect/ui/html";

import { pageShellView } from "../../features/page-shell-view.js";
import { railThemeForGame } from "../../features/ui/game-theme.js";
import { GamePickerApp } from "../game-picker/component.js";
import { PlannerApp } from "../planner/component.js";
import { loadGameDex } from "../planner/dex-loader.js";
import { AppRoute } from "../routes.js";
import type { AppRouteValue } from "../routes.js";

export const appRootId = "poketeam-app-ui";

export const appStateId = "poketeam-app-state";

export const AppProps = Schema.Struct({
  route: AppRoute,
});

export const AppModel = Schema.Struct({
  failedDexSlug: Schema.NullOr(Schema.String),
  pendingRoute: Schema.NullOr(AppRoute),
  route: AppRoute,
});

export const AppMessage = UiSchema.TaggedEnum({
  FailedGameDex: { gameSlug: Schema.NonEmptyString, route: AppRoute },
  LoadedGameDex: { route: AppRoute },
  RequestedRoute: { route: AppRoute },
  RetriedGameDex: { gameSlug: Schema.NonEmptyString, route: AppRoute },
});

type AppHtml = Html.H<typeof AppMessage.Type>;

export const LoadGameDexCmd = Command.make(
  "app/LoadGameDex",
  {
    args: {
      gameSlug: Schema.NonEmptyString,
      route: AppRoute,
    },
  },
  ({ gameSlug, route }) =>
    loadGameDex(gameSlug).pipe(
      Effect.as(AppMessage.LoadedGameDex({ route })),
      Effect.orElseSucceed(() => AppMessage.FailedGameDex({ gameSlug, route }))
    )
);

const matchesPendingRoute = (
  pendingRoute: AppRouteValue | null,
  route: AppRouteValue
): boolean =>
  pendingRoute !== null &&
  AppRoute.print(pendingRoute) === AppRoute.print(route);

const titleForRoute = (route: AppRouteValue): string =>
  AppRoute.match(route, {
    Home: () => "Pokémon Team Planner",
    NotFound: () => "404 — Pokémon Team Planner",
    Plan: ({ params }) => {
      const game = getGameSummary(params.gameSlug);

      return game === undefined
        ? "Unknown game — Pokémon Team Planner"
        : `${game.name} — Pokémon Team Planner`;
    },
  });

const statusShellView = (
  h: AppHtml,
  options: {
    readonly action: View.Input<typeof AppMessage.Type>;
    readonly description: string;
    readonly heading: string;
    readonly railTheme: ReturnType<typeof railThemeForGame>;
  }
) =>
  pageShellView(h, {
    main: h.section
      .class("mx-auto my-12 w-full max-w-lg px-4 text-center")
      .children(
        h.div
          .class(
            "flex flex-col items-center gap-4 rounded-2xl bg-surface p-8 shadow-[var(--shadow-card)]"
          )
          .children(
            h.h1
              .class("font-display text-xl font-bold text-foreground")
              .children(options.heading),
            h.p
              .class("text-sm text-secondary-foreground")
              .children(options.description),
            options.action
          )
      ),
    railTheme: options.railTheme,
  });

const notFoundView = (h: AppHtml) =>
  statusShellView(h, {
    action: h.a
      .attr("href", AppRoute.Home.href())
      .class(
        "poketeam-control inline-flex h-9 items-center rounded-full bg-accent px-4 text-sm font-semibold text-on-accent no-underline hover:bg-accent-hover"
      )
      .children("Choose a game"),
    description: "That planner route does not exist.",
    heading: "Page not found",
    railTheme: "crimson",
  });

const unknownGameView = (h: AppHtml, gameSlug: string) =>
  statusShellView(h, {
    action: h.a
      .attr("href", AppRoute.Home.href())
      .class(
        "poketeam-control inline-flex h-9 items-center rounded-full bg-accent px-4 text-sm font-semibold text-on-accent no-underline hover:bg-accent-hover"
      )
      .children("Choose a game"),
    description: `No Pokémon game matched "${gameSlug}".`,
    heading: "Unknown game",
    railTheme: "crimson",
  });

const dexLoadErrorView = (
  h: AppHtml,
  game: GameSummaryValue,
  route: AppRouteValue
) =>
  statusShellView(h, {
    action: h.button
      .attr("type", "button")
      .class(
        "poketeam-control inline-flex h-9 cursor-pointer items-center rounded-full bg-accent px-4 text-sm font-semibold text-on-accent hover:bg-accent-hover"
      )
      .on("click", AppMessage.RetriedGameDex({ gameSlug: game.slug, route }))
      .children("Retry loading Pokédex"),
    description: `Could not load the Pokédex dataset for ${game.name}. Check your connection and try again.`,
    heading: "Pokédex unavailable",
    railTheme: railThemeForGame(game.slug),
  });

export const AppShell = Html.component({
  message: AppMessage,
  model: AppModel,
  name: "AppShell",
  props: AppProps,
}).make({
  head: ({ model }) => [Head.title(titleForRoute(model.route))],
  init: ({ props }) => ({
    failedDexSlug: null,
    pendingRoute: null,
    route: props.route,
  }),
  subscriptions: ({ model }) => [
    Router.subscription(AppRoute, model.pendingRoute ?? model.route, (route) =>
      AppMessage.RequestedRoute({ route })
    ),
    model.pendingRoute !== null && Router.unsettled,
  ],
  update: {
    FailedGameDex: ($, { gameSlug, route }) =>
      matchesPendingRoute($.model.pendingRoute, route)
        ? $.set({ failedDexSlug: gameSlug, pendingRoute: null, route })
        : $.model,
    LoadedGameDex: ($, { route }) =>
      matchesPendingRoute($.model.pendingRoute, route)
        ? $.set({
            failedDexSlug: null,
            pendingRoute: null,
            route,
          }).viewTransition()
        : $.model,
    RequestedRoute: ($, { route }) => {
      if (AppRoute.guards.Plan(route)) {
        const { gameSlug } = route.params;

        if (
          getGameSummary(gameSlug) !== undefined &&
          getDexSectionsForGame(gameSlug) === undefined
        ) {
          return $.evolve({ failedDexSlug: null, pendingRoute: route }).run(
            LoadGameDexCmd.make({ gameSlug, route })
          );
        }
      }

      if (AppRoute.print($.model.route) === AppRoute.print(route)) {
        return $.evolve({ pendingRoute: null });
      }

      return $.set({
        failedDexSlug: null,
        pendingRoute: null,
        route,
      }).viewTransition();
    },
    RetriedGameDex: ($, { gameSlug, route }) =>
      $.evolve({ failedDexSlug: null, pendingRoute: route }).run(
        LoadGameDexCmd.make({ gameSlug, route })
      ),
  },
  view: (h, model) =>
    AppRoute.match(model.route, {
      Home: () => GamePickerApp(h, { key: "home", props: {} }),
      NotFound: () => notFoundView(h),
      Plan: ({ params }) => {
        const game = getGameSummary(params.gameSlug);

        if (game === undefined) {
          return unknownGameView(h, params.gameSlug);
        }

        if (
          model.failedDexSlug === game.slug ||
          getDexSectionsForGame(game.slug) === undefined
        ) {
          return dexLoadErrorView(h, game, model.route);
        }

        return PlannerApp(h, {
          key: game.slug,
          props: {
            gameSlug: game.slug,
            initialMembers: [],
          },
        });
      },
    }),
});
