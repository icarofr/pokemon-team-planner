import { Effect, Schema } from "effect";
import { Command, Router } from "effect/ui";

import { focusSearchCommand } from "../focus-search.js";
import { PlannerMessage } from "./message.js";

export const FocusSearchCmd = focusSearchCommand(
  "planner/FocusSearch",
  "#pokemon-search",
  () => PlannerMessage.NoOp()
);

export const ReadInitialHashCmd = Command.make(
  "planner/ReadInitialHash",
  { args: {} },
  () =>
    Effect.sync(() => {
      if (!("window" in globalThis)) {
        return PlannerMessage.NoOp();
      }

      const { hash } = window.location;

      if (hash.length <= 1 || hash.startsWith("#dex-")) {
        return PlannerMessage.NoOp();
      }

      return PlannerMessage.SyncedLocation({ hash });
    })
);

export const SyncBrowserUrlCmd = Command.make(
  "planner/SyncBrowserUrl",
  {
    args: {
      scrollToTop: Schema.optionalKey(Schema.Boolean),
      url: Schema.String,
    },
  },
  ({ scrollToTop, url }) =>
    Effect.sync(() => {
      if ("window" in globalThis) {
        window.history.replaceState(window.history.state, "", url);

        if (scrollToTop === true) {
          window.scrollTo({ behavior: "instant", top: 0 });
        }
      }

      return PlannerMessage.NoOp();
    })
);

export class NavigateToUrlCmd extends Command.Service<NavigateToUrlCmd>()(
  "planner/NavigateToUrl",
  {
    args: { url: Schema.String },
    success: PlannerMessage.cases.NoOp,
  }
) {
  static readonly layer = this.toLayer(
    Effect.gen(function* makeNavigateToUrl() {
      const router = yield* Router.Router;

      return ({ url }) =>
        router.navigate(url).pipe(Effect.as(PlannerMessage.NoOp()));
    })
  );
}

export const ScrollToSectionCmd = Command.make(
  "planner/ScrollToSection",
  { args: { slug: Schema.NonEmptyString } },
  ({ slug }) =>
    Effect.sync(() => {
      if (!("document" in globalThis && "window" in globalThis)) {
        return PlannerMessage.NoOp();
      }

      const target = document.querySelector(`#dex-${slug}`);

      if (target === null) {
        return PlannerMessage.NoOp();
      }

      const dock = document.querySelector<HTMLElement>("[data-team-dock]");
      const dockStyle = dock === null ? null : window.getComputedStyle(dock);

      const offset =
        dock !== null && dockStyle?.position === "sticky"
          ? dock.getBoundingClientRect().height + 16
          : 16;

      const top = Math.max(
        0,
        window.scrollY + target.getBoundingClientRect().top - offset
      );

      const prefersReducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;

      window.scrollTo({
        behavior: prefersReducedMotion ? "instant" : "smooth",
        top,
      });

      return PlannerMessage.NoOp();
    })
);

export const CopyShareUrlCmd = Command.make(
  "planner/CopyShareUrl",
  { args: { path: Schema.String } },
  ({ path }) =>
    Effect.gen(function* copyUrl() {
      if (!("window" in globalThis)) {
        return PlannerMessage.FailedCopyShareLink();
      }

      const fullUrl = new URL(path, window.location.origin).toString();

      if (navigator.clipboard === undefined) {
        return PlannerMessage.FailedCopyShareLink();
      }

      return yield* Effect.tryPromise({
        catch: () => PlannerMessage.FailedCopyShareLink(),
        try: () => navigator.clipboard.writeText(fullUrl),
      }).pipe(
        Effect.as(PlannerMessage.CopiedShareLink({ url: fullUrl })),
        Effect.orElseSucceed(() => PlannerMessage.FailedCopyShareLink())
      );
    })
);
