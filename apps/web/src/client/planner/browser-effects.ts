import { Effect, Schema } from "effect";
import { Command } from "effect/ui";

import { PlannerMessage } from "./message.js";

export const FocusSearchCmd = Command.make(
  "planner/FocusSearch",
  { args: {} },
  () =>
    Effect.sync(() => {
      if ("document" in globalThis) {
        const input = document.querySelector<HTMLInputElement>(
          "#pokemon-search, #game-search"
        );

        input?.focus();
        input?.select();
      }

      return PlannerMessage.NoOp();
    })
);

export const SyncBrowserUrlCmd = Command.make(
  "planner/SyncBrowserUrl",
  {
    args: {
      push: Schema.optionalKey(Schema.Boolean),
      scrollToTop: Schema.optionalKey(Schema.Boolean),
      url: Schema.String,
    },
  },
  ({ push, scrollToTop, url }) =>
    Effect.sync(() => {
      if ("window" in globalThis) {
        if (push === true) {
          window.history.pushState(window.history.state, "", url);
        } else {
          window.history.replaceState(window.history.state, "", url);
        }

        if (scrollToTop === true) {
          window.scrollTo({ behavior: "instant", top: 0 });
        }
      }

      return PlannerMessage.NoOp();
    })
);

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
        return PlannerMessage.CopiedShareLink({ url: fullUrl });
      }

      return yield* Effect.tryPromise({
        catch: () => PlannerMessage.FailedCopyShareLink(),
        try: () => navigator.clipboard.writeText(fullUrl),
      }).pipe(
        Effect.as(PlannerMessage.CopiedShareLink({ url: fullUrl })),
        Effect.orElseSucceed(() =>
          PlannerMessage.CopiedShareLink({ url: fullUrl })
        )
      );
    })
);
