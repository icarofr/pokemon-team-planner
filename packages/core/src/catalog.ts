import { Schema } from "effect";

import {
  buildVersionIndex,
  compileGameDexFromData,
  formKey,
  RawDexesMap,
  RawPokemonMap,
  RawVersionsMap,
  registerCatalogCompiler,
} from "./catalog-compiler.js";
import type { GameDataSliceValue } from "./catalog-compiler.js";
import rawDexes from "./data/dexes.json" with { type: "json" };
import rawPokemon from "./data/pokemon.json" with { type: "json" };
import rawVersions from "./data/versions.json" with { type: "json" };
import { getGameSummary } from "./games.js";
import { transferVersionTag } from "./text.js";

export {
  formatHmLabel,
  formatSpritePath,
  GameDataSlice,
  getDexSectionsForGame,
  getFixedTeraType,
  getGameSummary,
  getGlobalPokemonCard,
  getPokemonForGame,
  getPokemonMapForGame,
  getTypeChartForGeneration,
  listAllGames,
  registerGameDataSlice,
  resolveNumericOrSlug,
  UNKNOWN_SPRITE_PATH,
} from "./catalog-compiler.js";

export type {
  GameDataSliceValue,
  GenerationTypeChart,
  TypeChartEntry,
} from "./catalog-compiler.js";

const dexesData = Schema.decodeUnknownSync(RawDexesMap)(rawDexes);

const pokemonData = Schema.decodeUnknownSync(RawPokemonMap)(rawPokemon);

const versionsData = Schema.decodeUnknownSync(RawVersionsMap)(rawVersions);

const slugByFormKey = new Map<string, string>();

const slugByBaseId = new Map<number, string>();

for (const [slug, pokemon] of Object.entries(pokemonData)) {
  const key = formKey(pokemon.base_id, pokemon.form_id);

  slugByFormKey.set(key, slug);

  if (!slugByBaseId.has(pokemon.base_id) || pokemon.form_id === 0) {
    slugByBaseId.set(pokemon.base_id, slug);
  }
}

const versionsByFormKey = buildVersionIndex(versionsData);

registerCatalogCompiler(
  (gameSlug) => {
    const game = getGameSummary(gameSlug);

    return game === undefined
      ? undefined
      : compileGameDexFromData({
          dexesData,
          game,
          pokemonData,
          slugByFormKey,
          versionsByFormKey,
        });
  },
  (token) => {
    if (/^\d+$/u.test(token)) {
      return slugByBaseId.get(Math.trunc(Number(token)));
    }

    if (token.endsWith("-gmax")) {
      const base = token.slice(0, -5);
      const raw = pokemonData[base];

      return raw?.has_gigantamax === true ? token : undefined;
    }

    return pokemonData[token] === undefined ? undefined : token;
  }
);

export const extractGameDataSlice = (
  gameSlug: string
): GameDataSliceValue | undefined => {
  const game = getGameSummary(gameSlug);

  if (game === undefined) {
    return undefined;
  }

  const dexes: Record<string, (typeof dexesData)[string]> = {};
  const keys = new Set<string>();

  for (const dexSlug of game.dexSlugs) {
    const dex = dexesData[dexSlug];

    if (dex === undefined) {
      continue;
    }

    dexes[dexSlug] = dex;

    for (const group of Object.values(dex.order)) {
      for (const [baseId, formId] of group) {
        keys.add(formKey(baseId, formId));
      }
    }
  }

  const pokemon: Record<string, (typeof pokemonData)[string]> = {};

  for (const key of keys) {
    const slug = slugByFormKey.get(key);

    if (slug === undefined) {
      continue;
    }

    const entry = pokemonData[slug];

    if (entry !== undefined) {
      pokemon[slug] = entry;
    }
  }

  const allowedVersions = new Set<string>(
    game.versions.map((version) => version.slug)
  );

  if (game.transfer) {
    allowedVersions.add(transferVersionTag(game.slug));
  }

  const versions: Record<string, (typeof versionsData)[string]> = {};

  for (const [versionSlug, ids] of Object.entries(versionsData)) {
    if (!allowedVersions.has(versionSlug)) {
      continue;
    }

    const kept: (readonly [number, number])[] = [];

    for (const pair of ids) {
      if (keys.has(formKey(pair[0], pair[1]))) {
        kept.push(pair);
      }
    }

    if (kept.length > 0) {
      versions[versionSlug] = kept;
    }
  }

  return { dexes, pokemon, versions };
};
