import {
  getDexSectionsForGame,
  registerGameDataSlice,
} from "@poketeam/core/planner-client";
import type { GameDataSliceValue } from "@poketeam/core/planner-client";
import { Effect, Schema } from "effect";

interface DexSliceModule {
  readonly default: GameDataSliceValue;
}

const DEX_LOADERS = new Map<string, () => Promise<DexSliceModule>>([
  ["arceus", () => import("virtual:poketeam-dex/arceus")],
  ["b2w2", () => import("virtual:poketeam-dex/b2w2")],
  ["bdsp", () => import("virtual:poketeam-dex/bdsp")],
  ["bw", () => import("virtual:poketeam-dex/bw")],
  ["champions", () => import("virtual:poketeam-dex/champions")],
  ["colo", () => import("virtual:poketeam-dex/colo")],
  ["dppt", () => import("virtual:poketeam-dex/dppt")],
  ["frlg", () => import("virtual:poketeam-dex/frlg")],
  ["gsc", () => import("virtual:poketeam-dex/gsc")],
  ["hgss", () => import("virtual:poketeam-dex/hgss")],
  ["home", () => import("virtual:poketeam-dex/home")],
  ["lgpe", () => import("virtual:poketeam-dex/lgpe")],
  ["lza", () => import("virtual:poketeam-dex/lza")],
  ["oras", () => import("virtual:poketeam-dex/oras")],
  ["rby", () => import("virtual:poketeam-dex/rby")],
  ["rse", () => import("virtual:poketeam-dex/rse")],
  ["sm", () => import("virtual:poketeam-dex/sm")],
  ["sv", () => import("virtual:poketeam-dex/sv")],
  ["swsh", () => import("virtual:poketeam-dex/swsh")],
  ["usum", () => import("virtual:poketeam-dex/usum")],
  ["xd", () => import("virtual:poketeam-dex/xd")],
  ["xy", () => import("virtual:poketeam-dex/xy")],
]);

class GameDexLoadError extends Schema.TaggedError<
  GameDexLoadError,
  { readonly brand: unique symbol }
>()("GameDexLoadError", {
  game: Schema.String,
  reason: Schema.String,
}) {}

export const loadGameDex = Effect.fn("web.loadGameDex")(function* loadGameDex(
  gameSlug: string
) {
  if (getDexSectionsForGame(gameSlug) !== undefined) {
    return true;
  }

  const loader = DEX_LOADERS.get(gameSlug);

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
