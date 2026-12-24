import type {
  DexSectionValue,
  GameSummaryValue,
  PokemonCardValue,
  TeamFiltersValue,
} from "./schema.js";
import {
  normalizeSearchText,
  transferVersionTag,
  VERSION_UNIVERSAL_TAG,
} from "./text.js";

export { normalizeSearchText } from "./text.js";

const matchesVersion = (
  card: PokemonCardValue,
  game: GameSummaryValue,
  selectedVersions: readonly string[]
): boolean => {
  if (game.versions.length === 0) {
    return true;
  }

  if (selectedVersions.length === 0) {
    return false;
  }

  const gameVersionSlugs = game.versions.map((v) => v.slug);
  const transferTag = transferVersionTag(game.slug);

  if (selectedVersions.includes(VERSION_UNIVERSAL_TAG)) {
    const isUniversal =
      card.versions.length === 0 ||
      (gameVersionSlugs.every((slug) => !card.versions.includes(slug)) &&
        !card.versions.includes(transferTag));

    if (isUniversal) {
      return true;
    }
  }

  return selectedVersions.some((selected) => card.versions.includes(selected));
};

const matchesEvolutionStage = (
  card: PokemonCardValue,
  stages: readonly string[]
): boolean => {
  if (stages.length === 0) {
    return false;
  }

  return (
    (stages.includes("nfe") && !card.fullyEvolved) ||
    (stages.includes("fe") && card.fullyEvolved && !card.isMega) ||
    (stages.includes("mega") && card.isMega)
  );
};

const matchesTags = (
  card: PokemonCardValue,
  tags: readonly string[],
  includeMiscForms: boolean
): boolean => {
  if (!includeMiscForms && card.isMiscForm && !card.isMega) {
    return false;
  }

  if (tags.length === 0) {
    return true;
  }

  if (card.isGigantamaxVariant) {
    return tags.includes("gmax");
  }

  return (
    (tags.includes("nonlegendary") && card.isNonLegendary) ||
    (tags.includes("sublegendary") && card.isSubLegendary) ||
    (tags.includes("legendary") && card.isLegendary) ||
    (tags.includes("mythical") && card.isMythical) ||
    (tags.includes("misc_form") && card.isMiscForm)
  );
};

const matchesQueryText = (
  card: PokemonCardValue,
  rawQuery: string
): boolean => {
  const query = normalizeSearchText(rawQuery);

  if (query.length === 0) {
    return true;
  }

  return (
    normalizeSearchText(card.name).includes(query) ||
    normalizeSearchText(card.formName ?? "").includes(query) ||
    normalizeSearchText(card.slug).includes(query) ||
    String(card.baseId) === query
  );
};

const matchesTypeAndStage = (
  card: PokemonCardValue,
  filters: TeamFiltersValue
): boolean => {
  if (
    filters.includeTypes !== undefined &&
    filters.includeTypes.length > 0 &&
    !card.types.some((t) => filters.includeTypes?.includes(t) === true)
  ) {
    return false;
  }

  if (
    filters.excludeTypes !== undefined &&
    filters.excludeTypes.length > 0 &&
    card.types.some((t) => filters.excludeTypes?.includes(t) === true)
  ) {
    return false;
  }

  if (
    filters.evolutionStages !== undefined &&
    filters.evolutionStages.length > 0 &&
    !matchesEvolutionStage(card, filters.evolutionStages)
  ) {
    return false;
  }

  return (
    filters.generations === undefined ||
    filters.generations.length === 0 ||
    filters.generations.includes(card.generation)
  );
};

const matchesTraitsAndHms = (
  card: PokemonCardValue,
  filters: TeamFiltersValue
): boolean => {
  if (
    filters.colors !== undefined &&
    filters.colors.length > 0 &&
    !filters.colors.includes(card.color)
  ) {
    return false;
  }

  if (
    filters.experienceGroups !== undefined &&
    filters.experienceGroups.length > 0 &&
    !filters.experienceGroups.includes(card.experienceGroup)
  ) {
    return false;
  }

  if (
    filters.silhouettes !== undefined &&
    filters.silhouettes.length > 0 &&
    !filters.silhouettes.includes(card.silhouette)
  ) {
    return false;
  }

  return (
    filters.hms === undefined ||
    filters.hms.length === 0 ||
    filters.hms.every((hm) => card.hiddenMovesInGen.includes(hm))
  );
};

export const matchesPokemonFilters = (
  card: PokemonCardValue,
  game: GameSummaryValue,
  filters: TeamFiltersValue
): boolean => {
  if (!matchesQueryText(card, filters.query ?? "")) {
    return false;
  }

  if (!matchesTypeAndStage(card, filters)) {
    return false;
  }

  if (
    filters.versions !== undefined &&
    !matchesVersion(card, game, filters.versions)
  ) {
    return false;
  }

  if (
    !matchesTags(card, filters.tags ?? [], filters.includeMiscForms === true)
  ) {
    return false;
  }

  return matchesTraitsAndHms(card, filters);
};

export const filterDexSections = (
  sections: readonly DexSectionValue[],
  game: GameSummaryValue,
  filters: TeamFiltersValue,
  pickedSlugs?: ReadonlySet<string>
): readonly DexSectionValue[] => {
  const result: DexSectionValue[] = [];

  for (const section of sections) {
    const entries: PokemonCardValue[] = [];

    for (const card of section.entries) {
      if (pickedSlugs?.has(card.slug) === true) {
        continue;
      }

      if (matchesPokemonFilters(card, game, filters)) {
        entries.push(card);
      }
    }

    if (entries.length > 0) {
      result.push({
        entries,
        name: section.name,
        slug: section.slug,
      });
    }
  }

  return result;
};
