import { Cause, Effect, Schema } from "effect";
import { HtmlHydrate } from "effect/ui/html";

import { plannerCommandsLayer } from "./command.js";
import { PlannerApp } from "./component.js";
import { PlannerMessage } from "./message.js";
import { PlannerHandoff, plannerHandoffId, plannerRootId } from "./model.js";

const decodeHandoff = Schema.decodeEffect(
  Schema.fromJsonString(PlannerHandoff)
);

const parseGameFromPath = (pathname: string): string | undefined => {
  const match = /^\/plan\/(?<game>[a-z0-9_]+)\/?$/iu.exec(pathname);

  return match?.groups?.game;
};

export const hydratePlanner = Effect.fn("hydratePlanner")(
  function* hydratePlanner(page: Document) {
    const container = page.querySelector<HTMLDivElement>(`#${plannerRootId}`);
    const payload = page.querySelector(`#${plannerHandoffId}`);
    const browser = page.defaultView;

    if (container === null || payload === null || browser === null) {
      return yield* Effect.logError(
        "Planner hydration failed: missing root, handoff, or window"
      );
    }

    const { props, state } = yield* decodeHandoff(payload.textContent ?? "");

    const root = yield* HtmlHydrate.hydrateEffect(
      PlannerApp,
      props,
      container,
      state
    );

    yield* root.adopted;

    const syncLocation = () => {
      const gameSlug = parseGameFromPath(browser.location.pathname);

      const message =
        gameSlug === undefined
          ? PlannerMessage.SyncedLocation({ hash: browser.location.hash })
          : PlannerMessage.SyncedLocation({
              gameSlug,
              hash: browser.location.hash,
            });

      root.send(message);
    };

    if (browser.location.hash.length > 1) {
      syncLocation();
    }

    browser.addEventListener("hashchange", syncLocation);
    browser.addEventListener("popstate", syncLocation);

    container.dataset.hydrated = "true";

    return yield* Effect.never;
  },
  Effect.provide(plannerCommandsLayer),
  (_) => Effect.scoped(_),
  Effect.catchCause((cause) =>
    Cause.hasInterruptsOnly(cause)
      ? Effect.interrupt
      : Effect.logError("Planner hydration failed", cause)
  )
);
