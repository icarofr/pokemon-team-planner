import { Schema } from "effect";
import { Route } from "effect/ui";

const routeDefs = {
  Home: Route.make("/"),
  NotFound: Route.make("/*"),
  Plan: Route.make("/plan/:gameSlug", {
    params: { gameSlug: Schema.NonEmptyString },
  }),
} as const;

const BaseRoute = Route.union(routeDefs);

export const AppRoute = Route.union(
  routeDefs,
  Route.redirect("/plan", () => BaseRoute.Home())
);

export type AppRouteValue = typeof AppRoute.Type;
