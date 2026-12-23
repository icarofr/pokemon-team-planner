import { Schema } from "effect";

import rawGames from "./data/games.json" with { type: "json" };
import type { GameSummaryValue } from "./schema.js";

const RawGameVersion = Schema.Struct({
  name: Schema.NonEmptyString,
  slug: Schema.NonEmptyString,
});

const RawGame = Schema.Struct({
  dex_slugs: Schema.Array(Schema.NonEmptyString),
  gen: Schema.Int,
  gmax: Schema.optionalKey(Schema.Boolean),
  hm: Schema.optionalKey(Schema.Array(Schema.NonEmptyString)),
  mega: Schema.optionalKey(Schema.Boolean),
  name: Schema.optionalKey(Schema.NonEmptyString),
  tera: Schema.optionalKey(Schema.Boolean),
  transfer: Schema.optionalKey(Schema.Boolean),
  versions: Schema.optionalKey(Schema.Array(RawGameVersion)),
});

const RawGamesMap = Schema.Record(Schema.String, RawGame);

const gamesData = Schema.decodeUnknownSync(RawGamesMap)(rawGames);

const formatGameName = (game: typeof RawGame.Type): string => {
  if (game.name !== undefined) {
    return game.name;
  }

  const versions = (game.versions ?? []).map((v) => `Pokémon ${v.name}`);

  if (versions.length > 2) {
    const last = versions.at(-1);

    if (last !== undefined) {
      return `${versions.slice(0, -1).join(", ")}, and ${last}`;
    }
  }

  return versions.join(" and ");
};

const GAME_SUMMARIES: readonly GameSummaryValue[] = Object.entries(
  gamesData
).map(([slug, game]) => ({
  dexSlugs: game.dex_slugs,
  gen: game.gen,
  gmax: game.gmax === true,
  hms: game.hm ?? [],
  mega: game.mega === true,
  name: formatGameName(game),
  slug,
  tera: game.tera === true,
  transfer: game.transfer === true,
  versions: game.versions ?? [],
}));

const GAME_BY_SLUG = new Map<string, GameSummaryValue>(
  GAME_SUMMARIES.map((game) => [game.slug, game])
);

export const listAllGames = (): readonly GameSummaryValue[] => GAME_SUMMARIES;

export const getGameSummary = (slug: string): GameSummaryValue | undefined =>
  GAME_BY_SLUG.get(slug);

export const normalizeGameQuery = (value: string): string =>
  value
    .normalize("NFD")
    .replaceAll(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
