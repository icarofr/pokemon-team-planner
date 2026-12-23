import { getGameSummary } from "@poketeam/core/games";
import { Cause, Effect, Schema } from "effect";
import { HtmlHydrate } from "effect/ui/html";

import {
  GamePickerApp,
  GamePickerHandoff,
  gamePickerHandoffId,
  gamePickerRootId,
} from "./component.js";

const decodeHandoff = Schema.decodeEffect(
  Schema.fromJsonString(GamePickerHandoff)
);

const extractHashGameSlug = (hash: string): string | undefined => {
  const cleaned = hash.replace(/^#+/u, "").trim();

  if (cleaned.length === 0) {
    return undefined;
  }

  const firstSegment = cleaned.split("+")[0]?.toLowerCase() ?? "";

  return getGameSummary(firstSegment)?.slug;
};

export const hydrateGamePicker = Effect.fn("hydrateGamePicker")(
  function* hydrateGamePicker(page: Document) {
    const container = page.querySelector<HTMLDivElement>(
      `#${gamePickerRootId}`
    );

    const payload = page.querySelector(`#${gamePickerHandoffId}`);
    const browser = page.defaultView;

    if (container === null || payload === null || browser === null) {
      return yield* Effect.logError(
        "GamePicker hydration failed: missing root, handoff, or window"
      );
    }

    const legacyGameSlug = extractHashGameSlug(browser.location.hash);

    if (legacyGameSlug !== undefined) {
      browser.location.replace(
        `/plan/${legacyGameSlug}${browser.location.hash}`
      );

      return yield* Effect.never;
    }

    const { props, state } = yield* decodeHandoff(payload.textContent ?? "");

    const root = yield* HtmlHydrate.hydrateEffect(
      GamePickerApp,
      props,
      container,
      state
    );

    yield* root.adopted;

    container.dataset.hydrated = "true";

    return yield* Effect.never;
  },
  (_) => Effect.scoped(_),
  Effect.catchCause((cause) =>
    Cause.hasInterruptsOnly(cause)
      ? Effect.interrupt
      : Effect.logError("GamePicker hydration failed", cause)
  )
);
