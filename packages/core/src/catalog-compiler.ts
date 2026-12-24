import { Schema } from "effect";

import rawTypes from "./data/types.json" with { type: "json" };
import { getGameSummary } from "./games.js";
import {
  ExperienceGroup,
  GenderCode,
  PokemonColor,
  PokemonTypeName,
} from "./schema.js";
import type {
  DexSectionValue,
  GameSummaryValue,
  PokemonCardValue,
  PokemonTypeNameValue,
} from "./schema.js";

export const RawDex = Schema.Struct({
  name: Schema.NonEmptyString,
  order: Schema.Record(
    Schema.String,
    Schema.Array(Schema.Tuple([Schema.Int, Schema.Int]))
  ),
});

export const RawDexesMap = Schema.Record(Schema.String, RawDex);

const RawPastType = Schema.Struct({
  generation: Schema.Int,
  pokemon_type: Schema.Array(PokemonTypeName),
});

export const RawPokemon = Schema.Struct({
  base_id: Schema.Int,
  color: PokemonColor,
  egg_group: Schema.Array(Schema.String),
  evolution_ids: Schema.optionalKey(
    Schema.Array(Schema.Tuple([Schema.Int, Schema.Int]))
  ),
  experience_group: ExperienceGroup,
  form_id: Schema.Int,
  form_name: Schema.optionalKey(Schema.String),
  gender: Schema.Array(GenderCode),
  gender_ratio: Schema.Int,
  generation: Schema.Int,
  has_gigantamax: Schema.optionalKey(Schema.Boolean),
  hidden_moves: Schema.optionalKey(
    Schema.Record(Schema.String, Schema.Array(Schema.Int))
  ),
  is_baby: Schema.optionalKey(Schema.Boolean),
  is_battle_only: Schema.optionalKey(Schema.Boolean),
  is_cosmetic: Schema.optionalKey(Schema.Boolean),
  is_legendary: Schema.optionalKey(Schema.Boolean),
  is_mega: Schema.optionalKey(Schema.Boolean),
  is_mythical: Schema.optionalKey(Schema.Boolean),
  is_paradox: Schema.optionalKey(Schema.Boolean),
  is_sublegendary: Schema.optionalKey(Schema.Boolean),
  is_ub: Schema.optionalKey(Schema.Boolean),
  name: Schema.NonEmptyString,
  past_type: Schema.optionalKey(RawPastType),
  pokemon_type: Schema.Array(PokemonTypeName),
  // oxlint-disable-next-line anti-slop/no-shape-in-symbol-names -- External Pokédex dataset uses `shape` as the JSON key for body silhouettes.
  shape: Schema.Int,
});

export const RawPokemonMap = Schema.Record(Schema.String, RawPokemon);

const RawTypeRelation = Schema.Struct({
  immune2: Schema.Array(PokemonTypeName),
  resists: Schema.Array(PokemonTypeName),
  weak2: Schema.Array(PokemonTypeName),
});

const RawTypeGeneration = Schema.Struct({
  generation: Schema.Int,
  type_data: Schema.Record(Schema.String, RawTypeRelation),
});

const RawTypesList = Schema.Array(RawTypeGeneration);

export const RawVersionsMap = Schema.Record(
  Schema.String,
  Schema.Array(Schema.Tuple([Schema.Int, Schema.Int]))
);

export const GameDataSlice = Schema.Struct({
  dexes: RawDexesMap,
  pokemon: RawPokemonMap,
  versions: RawVersionsMap,
});

export type GameDataSliceValue = typeof GameDataSlice.Type;

export interface TypeChartEntry {
  readonly immuneTo: readonly PokemonTypeNameValue[];
  readonly resists: readonly PokemonTypeNameValue[];
  readonly superEffectiveAgainst: readonly PokemonTypeNameValue[];
  readonly weakTo: readonly PokemonTypeNameValue[];
}

export interface GenerationTypeChart {
  readonly generation: number;
  readonly orderedTypes: readonly PokemonTypeNameValue[];
  readonly relations: ReadonlyMap<PokemonTypeNameValue, TypeChartEntry>;
}

export interface CompiledGameDex {
  readonly bySlug: ReadonlyMap<string, PokemonCardValue>;
  readonly game: GameSummaryValue;
  readonly sections: readonly DexSectionValue[];
  readonly slugByBaseId: ReadonlyMap<number, string>;
}

const typesData = Schema.decodeUnknownSync(RawTypesList)(rawTypes);

export const formKey = (baseId: number, formId: number): string =>
  `${baseId}:${formId}`;

const buildTypeChart = (
  entry: typeof RawTypeGeneration.Type
): GenerationTypeChart => {
  const orderedTypes: PokemonTypeNameValue[] = [];
  const rawEntries = Object.entries(entry.type_data);

  for (const [typeKey] of rawEntries) {
    if (Schema.is(PokemonTypeName)(typeKey)) {
      orderedTypes.push(typeKey);
    }
  }

  const weakens = new Map<PokemonTypeNameValue, PokemonTypeNameValue[]>();

  for (const typeName of orderedTypes) {
    weakens.set(typeName, []);
  }

  for (const defendingType of orderedTypes) {
    const relation = entry.type_data[defendingType];

    if (relation === undefined) {
      continue;
    }

    for (const attackingType of relation.weak2) {
      weakens.get(attackingType)?.push(defendingType);
    }
  }

  const relations = new Map<PokemonTypeNameValue, TypeChartEntry>();

  for (const typeName of orderedTypes) {
    const relation = entry.type_data[typeName];

    if (relation === undefined) {
      continue;
    }

    relations.set(typeName, {
      immuneTo: relation.immune2,
      resists: relation.resists,
      superEffectiveAgainst: weakens.get(typeName) ?? [],
      weakTo: relation.weak2,
    });
  }

  return {
    generation: entry.generation,
    orderedTypes,
    relations,
  };
};

const TYPE_CHARTS: readonly GenerationTypeChart[] =
  typesData.map(buildTypeChart);

export { getGameSummary, listAllGames } from "./games.js";

export const getTypeChartForGeneration = (gen: number): GenerationTypeChart => {
  for (const chart of TYPE_CHARTS) {
    if (chart.generation <= gen) {
      return chart;
    }
  }

  const [fallback] = TYPE_CHARTS;

  if (fallback === undefined) {
    return {
      generation: 6,
      orderedTypes: [],
      relations: new Map(),
    };
  }

  return fallback;
};

const pickGenderCode = (
  genders: readonly string[],
  isGmax: boolean,
  female: boolean
): string => {
  const [primary = "mf", secondary = primary] = genders;

  if (isGmax && genders.length > 1) {
    return "mf";
  }

  if (female && genders.length === 2) {
    return secondary;
  }

  return primary;
};

export const formatSpritePath = (options: {
  readonly baseId: number;
  readonly female?: boolean | undefined;
  readonly formId: number;
  readonly genders: readonly string[];
  readonly gmax?: boolean | undefined;
  readonly shiny?: boolean | undefined;
}): string => {
  const dir = options.shiny === true ? "shiny-pokemon" : "pokemon";
  const base = String(options.baseId).padStart(4, "0");
  const form = String(options.formId).padStart(3, "0");
  const isGmax = options.gmax === true;

  const genderCode = pickGenderCode(
    options.genders,
    isGmax,
    options.female === true
  );

  const suffix = isGmax ? "g" : "n";

  return `/img/${dir}/${base}_${form}_${genderCode}_${suffix}.png`;
};

export const UNKNOWN_SPRITE_PATH = "/img/pokemon/0000_000_uk_n.png";

export const formatHmLabel = (move: string): string =>
  move
    .split("_")
    .map((part) => `${part.charAt(0).toUpperCase()}${part.slice(1)}`)
    .join(" ");

export const getFixedTeraType = (
  slug: string
): PokemonTypeNameValue | undefined => {
  if (slug === "ogerpon") {
    return "grass";
  }

  if (slug === "ogerpon-wellspring") {
    return "water";
  }

  if (slug === "ogerpon-hearthflame") {
    return "fire";
  }

  if (slug === "ogerpon-cornerstone") {
    return "rock";
  }

  return undefined;
};

const isMiscFormForGame = (
  raw: typeof RawPokemon.Type,
  gameSlug: string
): boolean => {
  if (raw.name === "Vivillon") {
    if (gameSlug === "sv") {
      return raw.form_name !== "Fancy Pattern";
    }

    if (gameSlug === "champions") {
      return raw.form_name !== "High Plains Pattern";
    }
  }

  const isMega = raw.is_mega === true;
  const isBattleOnly = raw.is_battle_only === true;
  const isCosmetic = raw.is_cosmetic === true;

  return (
    (isBattleOnly && !isMega) ||
    isCosmetic ||
    (raw.form_id > 0 && (raw.name === "Arceus" || raw.name === "Silvally"))
  );
};

const hiddenMovesForGen = (
  raw: typeof RawPokemon.Type,
  gen: number
): readonly string[] => {
  if (raw.hidden_moves === undefined) {
    return [];
  }

  const moves: string[] = [];

  for (const [move, gens] of Object.entries(raw.hidden_moves)) {
    if (gens.includes(gen)) {
      moves.push(move);
    }
  }

  return moves;
};

const buildPokemonCard = (options: {
  readonly baseSlug: string;
  readonly dexKeys: ReadonlySet<string>;
  readonly game: GameSummaryValue;
  readonly isGigantamaxVariant: boolean;
  readonly raw: typeof RawPokemon.Type;
  readonly versionsByFormKey: ReadonlyMap<string, readonly string[]>;
}): PokemonCardValue => {
  const {
    baseSlug,
    dexKeys,
    game,
    isGigantamaxVariant,
    raw,
    versionsByFormKey,
  } = options;

  const slug = isGigantamaxVariant ? `${baseSlug}-gmax` : baseSlug;

  const types =
    raw.past_type !== undefined && game.gen < raw.past_type.generation
      ? raw.past_type.pokemon_type
      : raw.pokemon_type;

  const fullyEvolved =
    raw.evolution_ids === undefined
      ? true
      : !raw.evolution_ids.some(([evoBase, evoForm]) =>
          dexKeys.has(formKey(evoBase, evoForm))
        );

  const isSubLegendary =
    raw.is_sublegendary === true || (game.gen < 9 && raw.is_ub === true);

  const isLegendary = raw.is_legendary === true;
  const isMythical = raw.is_mythical === true;
  const formName = isGigantamaxVariant ? "Gigantamax" : raw.form_name;

  const baseCard: PokemonCardValue = {
    baseId: raw.base_id,
    color: raw.color,
    eggGroups: raw.egg_group,
    experienceGroup: raw.experience_group,
    formId: raw.form_id,
    fullyEvolved,
    genders: raw.gender,
    generation: isGigantamaxVariant ? 8 : raw.generation,
    hasGenderDiff: !isGigantamaxVariant && raw.gender.length === 2,
    hasGigantamax: raw.has_gigantamax === true,
    hiddenMovesInGen: hiddenMovesForGen(raw, game.gen),
    isBattleOnly: raw.is_battle_only === true,
    isCosmetic: raw.is_cosmetic === true,
    isGigantamaxVariant,
    isLegendary,
    isMega: raw.is_mega === true,
    isMiscForm: isMiscFormForGame(raw, game.slug),
    isMythical,
    isNonLegendary: !(isSubLegendary || isLegendary || isMythical),
    isParadox: raw.is_paradox === true,
    isSubLegendary,
    isUltraBeast: raw.is_ub === true,
    name: raw.name,
    shinyAllowed: slug !== "floette-eternal" && slug !== "floette-mega",
    // oxlint-disable-next-line anti-slop/no-shape-in-symbol-names -- External JSON dataset uses `shape` for silhouette ID.
    silhouette: raw.shape,
    slug,
    spritePath: formatSpritePath({
      baseId: raw.base_id,
      formId: raw.form_id,
      genders: raw.gender,
      gmax: isGigantamaxVariant,
    }),
    teraAllowed: game.tera && !slug.includes("terapagos"),
    types,
    versions: versionsByFormKey.get(formKey(raw.base_id, raw.form_id)) ?? [],
  };

  return formName === undefined ? baseCard : { ...baseCard, formName };
};

export const buildVersionIndex = (
  versionsData: typeof RawVersionsMap.Type
): ReadonlyMap<string, readonly string[]> => {
  const out = new Map<string, string[]>();

  for (const [versionSlug, ids] of Object.entries(versionsData)) {
    for (const [baseId, formId] of ids) {
      const key = formKey(baseId, formId);
      const list = out.get(key);

      if (list === undefined) {
        out.set(key, [versionSlug]);
      } else {
        list.push(versionSlug);
      }
    }
  }

  return out;
};

export const compileGameDexFromData = (options: {
  readonly dexesData: typeof RawDexesMap.Type;
  readonly game: GameSummaryValue;
  readonly pokemonData: typeof RawPokemonMap.Type;
  readonly slugByFormKey: ReadonlyMap<string, string>;
  readonly versionsByFormKey: ReadonlyMap<string, readonly string[]>;
}): CompiledGameDex => {
  const { dexesData, game, pokemonData, slugByFormKey, versionsByFormKey } =
    options;

  const dexKeys = new Set<string>();

  for (const dexSlug of game.dexSlugs) {
    const dex = dexesData[dexSlug];

    if (dex === undefined) {
      continue;
    }

    for (const group of Object.values(dex.order)) {
      for (const [baseId, formId] of group) {
        dexKeys.add(formKey(baseId, formId));
      }
    }
  }

  const bySlug = new Map<string, PokemonCardValue>();
  const slugByBaseId = new Map<number, string>();
  const sections: DexSectionValue[] = [];

  for (const dexSlug of game.dexSlugs) {
    const dex = dexesData[dexSlug];

    if (dex === undefined) {
      continue;
    }

    const entries: PokemonCardValue[] = [];

    const sortedNumbers = Object.keys(dex.order).toSorted(
      (left, right) => Number(left) - Number(right)
    );

    for (const num of sortedNumbers) {
      const ids = dex.order[num];

      if (ids === undefined) {
        continue;
      }

      const sortedIds = ids.toSorted(
        (left, right) => left[0] - right[0] || left[1] - right[1]
      );

      for (const [baseId, formId] of sortedIds) {
        const baseSlug = slugByFormKey.get(formKey(baseId, formId));

        if (baseSlug === undefined) {
          continue;
        }

        const raw = pokemonData[baseSlug];

        if (raw === undefined) {
          continue;
        }

        const normalCard = buildPokemonCard({
          baseSlug,
          dexKeys,
          game,
          isGigantamaxVariant: false,
          raw,
          versionsByFormKey,
        });

        entries.push(normalCard);

        if (!bySlug.has(normalCard.slug)) {
          bySlug.set(normalCard.slug, normalCard);
        }

        if (!slugByBaseId.has(normalCard.baseId) || normalCard.formId === 0) {
          slugByBaseId.set(normalCard.baseId, normalCard.slug);
        }

        if (
          game.gmax &&
          raw.has_gigantamax === true &&
          raw.is_cosmetic !== true
        ) {
          const gmaxCard = buildPokemonCard({
            baseSlug,
            dexKeys,
            game,
            isGigantamaxVariant: true,
            raw,
            versionsByFormKey,
          });

          entries.push(gmaxCard);

          if (!bySlug.has(gmaxCard.slug)) {
            bySlug.set(gmaxCard.slug, gmaxCard);
          }
        }
      }
    }

    sections.push({
      entries,
      name: dex.name,
      slug: dexSlug,
    });
  }

  return { bySlug, game, sections, slugByBaseId };
};

const compiledGamesCache = new Map<string, CompiledGameDex>();

interface FullCatalogHooks {
  compiler?: (gameSlug: string) => CompiledGameDex | undefined;
  slugResolver?: (token: string) => string | undefined;
}

const fullCatalogHooks: FullCatalogHooks = {};

export const registerCatalogCompiler = (
  compiler: (gameSlug: string) => CompiledGameDex | undefined,
  slugResolver: (token: string) => string | undefined
): void => {
  fullCatalogHooks.compiler = compiler;
  fullCatalogHooks.slugResolver = slugResolver;
};

export const registerGameDataSlice = (
  gameSlug: string,
  slice: GameDataSliceValue
): CompiledGameDex | undefined => {
  const existing = compiledGamesCache.get(gameSlug);

  if (existing !== undefined) {
    return existing;
  }

  const game = getGameSummary(gameSlug);

  if (game === undefined) {
    return undefined;
  }

  const slugByFormKey = new Map<string, string>();

  for (const [slug, pokemon] of Object.entries(slice.pokemon)) {
    slugByFormKey.set(formKey(pokemon.base_id, pokemon.form_id), slug);
  }

  const compiled = compileGameDexFromData({
    dexesData: slice.dexes,
    game,
    pokemonData: slice.pokemon,
    slugByFormKey,
    versionsByFormKey: buildVersionIndex(slice.versions),
  });

  compiledGamesCache.set(gameSlug, compiled);

  return compiled;
};

const getCompiledGame = (gameSlug: string): CompiledGameDex | undefined => {
  const cached = compiledGamesCache.get(gameSlug);

  if (cached !== undefined) {
    return cached;
  }

  if (fullCatalogHooks.compiler === undefined) {
    return undefined;
  }

  const compiled = fullCatalogHooks.compiler(gameSlug);

  if (compiled !== undefined) {
    compiledGamesCache.set(gameSlug, compiled);
  }

  return compiled;
};

export const getDexSectionsForGame = (
  gameSlug: string
): readonly DexSectionValue[] | undefined =>
  getCompiledGame(gameSlug)?.sections;

export const getPokemonMapForGame = (
  gameSlug: string
): ReadonlyMap<string, PokemonCardValue> | undefined =>
  getCompiledGame(gameSlug)?.bySlug;

export const getPokemonForGame = (
  gameSlug: string,
  pokemonSlug: string
): PokemonCardValue | undefined =>
  getCompiledGame(gameSlug)?.bySlug.get(pokemonSlug);

export const resolveNumericOrSlug = (
  token: string,
  gameSlug?: string
): string | undefined => {
  const numeric = /^\d+$/u.test(token);

  const targetCompiled =
    gameSlug === undefined ? undefined : getCompiledGame(gameSlug);

  if (targetCompiled !== undefined) {
    if (numeric) {
      const found = targetCompiled.slugByBaseId.get(Math.trunc(Number(token)));

      if (found !== undefined) {
        return found;
      }
    } else if (targetCompiled.bySlug.has(token)) {
      return token;
    }
  }

  if (fullCatalogHooks.slugResolver !== undefined) {
    return fullCatalogHooks.slugResolver(token);
  }

  if (numeric) {
    const id = Math.trunc(Number(token));

    for (const compiled of compiledGamesCache.values()) {
      const found = compiled.slugByBaseId.get(id);

      if (found !== undefined) {
        return found;
      }
    }

    return undefined;
  }

  for (const compiled of compiledGamesCache.values()) {
    if (compiled.bySlug.has(token)) {
      return token;
    }
  }

  return undefined;
};

export const getGlobalPokemonCard = (
  slug: string
): PokemonCardValue | undefined => getPokemonForGame("home", slug);
