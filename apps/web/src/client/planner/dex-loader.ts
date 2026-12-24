import {
  getDexSectionsForGame,
  registerGameDataSlice,
} from "@poketeam/core/planner-client";
import { Effect, Schema } from "effect";
import dexSliceLoaders from "virtual:poketeam-dex-index";

export class GameDexLoadError extends Schema.TaggedError<
  GameDexLoadError,
  { readonly brand: unique symbol }
>()("GameDexLoadError", {
  game: Schema.String,
  reason: Schema.String,
}) {}

export const isGameDexLoaded = (gameSlug: string): boolean =>
  getDexSectionsForGame(gameSlug) !== undefined;

export const loadGameDex = Effect.fn("web.loadGameDex")(function* loadGameDex(
  gameSlug: string
) {
  if (isGameDexLoaded(gameSlug)) {
    return true;
  }

  const loader = dexSliceLoaders[gameSlug];

  if (loader === undefined) {
    return yield* new GameDexLoadError({
      game: gameSlug,
      reason: `No dex slice registered for ${gameSlug}`,
    });
  }

  const mod = yield* Effect.tryPromise({
    catch: (cause) =>
      new GameDexLoadError({
        game: gameSlug,
        reason: String(cause),
      }),
    try: () => loader(),
  });

  registerGameDataSlice(gameSlug, mod.default);

  return true;
});
