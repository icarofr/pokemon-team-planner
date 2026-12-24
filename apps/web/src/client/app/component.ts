import {
  getDexSectionsForGame,
  getGameSummary,
} from "@poketeam/core/planner-client";
import { Effect, Schema } from "effect";
import { Command, Head, Router, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

import { pageShellView } from "../../features/page-shell-view.js";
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
  pendingRoute: Schema.NullOr(AppRoute),
  route: AppRoute,
});

export const AppMessage = UiSchema.TaggedEnum({
  FailedGameDex: { route: AppRoute },
  LoadedGameDex: { route: AppRoute },
  RequestedRoute: { route: AppRoute },
});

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
      Effect.orElseSucceed(() => AppMessage.FailedGameDex({ route }))
    )
);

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

const notFoundView = (h: Html.H<typeof AppMessage.Type>) =>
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
              .children("Page not found"),
            h.p
              .class("text-sm text-secondary-foreground")
              .children("That planner route does not exist."),
            h.a
              .attr("href", AppRoute.Home.href())
              .class(
                "poketeam-control inline-flex h-9 items-center rounded-full bg-accent px-4 text-sm font-semibold text-on-accent no-underline hover:bg-accent-hover"
              )
              .children("Choose a game")
          )
      ),
    railTheme: "crimson",
  });

export const AppShell = Html.component({
  message: AppMessage,
  model: AppModel,
  name: "AppShell",
  props: AppProps,
}).make({
  head: ({ model }) => [Head.title(titleForRoute(model.route))],
  init: ({ props }) => ({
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
    FailedGameDex: ($, { route }) => {
      if (
        $.model.pendingRoute === null ||
        AppRoute.print($.model.pendingRoute) !== AppRoute.print(route)
      ) {
        return $.model;
      }

      return $.set({ pendingRoute: null, route });
    },
    LoadedGameDex: ($, { route }) => {
      if (
        $.model.pendingRoute === null ||
        AppRoute.print($.model.pendingRoute) !== AppRoute.print(route)
      ) {
        return $.model;
      }

      return $.set({ pendingRoute: null, route }).viewTransition();
    },
    RequestedRoute: ($, { route }) => {
      if (AppRoute.guards.Plan(route)) {
        const { gameSlug } = route.params;

        if (
          getGameSummary(gameSlug) !== undefined &&
          getDexSectionsForGame(gameSlug) === undefined
        ) {
          return $.evolve({ pendingRoute: route }).run(
            LoadGameDexCmd.make({ gameSlug, route })
          );
        }
      }

      if (AppRoute.print($.model.route) === AppRoute.print(route)) {
        return $.evolve({ pendingRoute: null });
      }

      return $.set({ pendingRoute: null, route }).viewTransition();
    },
  },
  view: (h, model) =>
    AppRoute.match(model.route, {
      Home: () => GamePickerApp(h, { key: "home", props: {} }),
      NotFound: () => notFoundView(h),
      Plan: ({ params }) =>
        PlannerApp(h, {
          key: params.gameSlug,
          props: {
            gameSlug: params.gameSlug,
            initialMembers: [],
          },
        }),
    }),
});
