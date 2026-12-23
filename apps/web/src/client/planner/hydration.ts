import { Cause, Effect, Schema } from "effect";
import { HtmlHydrate } from "effect/ui/html";

import { plannerCommandsLayer } from "./command.js";
import { PlannerApp } from "./component.js";
import { PlannerMessage } from "./message.js";
import { PlannerHandoff, plannerHandoffId, plannerRootId } from "./model.js";
import { DEX_EXPAND_STEP } from "./transitions.js";

const decodeHandoff = Schema.decodeEffect(
  Schema.fromJsonString(PlannerHandoff)
);

const parseGameFromPath = (pathname: string): string | undefined => {
  const match = /^\/plan\/(?<game>[a-z0-9_]+)\/?$/iu.exec(pathname);

  return match?.groups?.game;
};

const attachDexScrollObserver = (
  container: HTMLElement,
  send: (message: typeof PlannerMessage.Type) => void
): (() => void) | null => {
  if (!("IntersectionObserver" in globalThis)) {
    return null;
  }

  const intersection = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) {
          continue;
        }

        const slug =
          entry.target instanceof HTMLElement
            ? entry.target.dataset.dexSentinel
            : undefined;

        if (slug !== undefined && slug.length > 0) {
          send(
            PlannerMessage.ExpandedDexSection({
              slug,
              step: DEX_EXPAND_STEP,
            })
          );
        }
      }
    },
    { rootMargin: "480px 0px" }
  );

  const observeAll = () => {
    const sentinels = container.querySelectorAll("[data-dex-sentinel]");

    for (const sentinel of sentinels) {
      intersection.observe(sentinel);
    }
  };

  observeAll();

  const mutation = new MutationObserver(() => {
    observeAll();
  });

  mutation.observe(container, { childList: true, subtree: true });

  return () => {
    mutation.disconnect();
    intersection.disconnect();
  };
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
      if (browser.location.hash.startsWith("#dex-")) {
        return;
      }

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

    const detachObserver = attachDexScrollObserver(container, (message) => {
      root.send(message);
    });

    yield* Effect.addFinalizer(() =>
      Effect.sync(() => {
        detachObserver?.();
        browser.removeEventListener("hashchange", syncLocation);
        browser.removeEventListener("popstate", syncLocation);
      })
    );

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
