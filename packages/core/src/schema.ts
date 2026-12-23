import { Schema } from "effect";

export const ALL_POKEMON_TYPES = [
  "normal",
  "fighting",
  "flying",
  "poison",
  "ground",
  "rock",
  "bug",
  "ghost",
  "steel",
  "fire",
  "water",
  "grass",
  "electric",
  "psychic",
  "ice",
  "dragon",
  "dark",
  "fairy",
] as const;

export const PokemonTypeName = Schema.Literals(ALL_POKEMON_TYPES);

export type PokemonTypeNameValue = typeof PokemonTypeName.Type;

export const POKEMON_COLORS = [
  "red",
  "blue",
  "yellow",
  "green",
  "black",
  "brown",
  "purple",
  "gray",
  "white",
  "pink",
] as const;

export const PokemonColor = Schema.Literals(POKEMON_COLORS);

export type PokemonColorValue = typeof PokemonColor.Type;

export const EXPERIENCE_GROUPS = [
  "Erratic",
  "Fast",
  "Medium Fast",
  "Medium Slow",
  "Slow",
  "Fluctuating",
] as const;

export const ExperienceGroup = Schema.Literals(EXPERIENCE_GROUPS);

export type ExperienceGroupValue = typeof ExperienceGroup.Type;

export const GENDER_CODES = ["mf", "fd", "md", "fo", "mo", "uk"] as const;

export const GenderCode = Schema.Literals(GENDER_CODES);

export type GenderCodeValue = typeof GenderCode.Type;

export const EVOLUTION_STAGES = ["nfe", "fe", "mega"] as const;

export const EvolutionStage = Schema.Literals(EVOLUTION_STAGES);

export type EvolutionStageValue = typeof EvolutionStage.Type;

export const POKEMON_TAG_FILTERS = [
  "nonlegendary",
  "sublegendary",
  "legendary",
  "mythical",
  "gmax",
  "misc_form",
] as const;

export const PokemonTagFilter = Schema.Literals(POKEMON_TAG_FILTERS);

export type PokemonTagFilterValue = typeof PokemonTagFilter.Type;

export const GameVersion = Schema.Struct({
  name: Schema.NonEmptyString,
  slug: Schema.NonEmptyString,
});

export type GameVersionValue = typeof GameVersion.Type;

export const GameSummary = Schema.Struct({
  dexSlugs: Schema.Array(Schema.NonEmptyString),
  gen: Schema.Int,
  gmax: Schema.Boolean,
  hms: Schema.Array(Schema.NonEmptyString),
  mega: Schema.Boolean,
  name: Schema.NonEmptyString,
  slug: Schema.NonEmptyString,
  tera: Schema.Boolean,
  transfer: Schema.Boolean,
  versions: Schema.Array(GameVersion),
});

export type GameSummaryValue = typeof GameSummary.Type;

export const PokemonCard = Schema.Struct({
  baseId: Schema.Int,
  color: PokemonColor,
  eggGroups: Schema.Array(Schema.String),
  experienceGroup: ExperienceGroup,
  formId: Schema.Int,
  formName: Schema.optionalKey(Schema.String),
  fullyEvolved: Schema.Boolean,
  genders: Schema.Array(GenderCode),
  generation: Schema.Int,
  hasGenderDiff: Schema.Boolean,
  hasGigantamax: Schema.Boolean,
  hiddenMovesInGen: Schema.Array(Schema.String),
  isBattleOnly: Schema.Boolean,
  isCosmetic: Schema.Boolean,
  isGigantamaxVariant: Schema.Boolean,
  isLegendary: Schema.Boolean,
  isMega: Schema.Boolean,
  isMiscForm: Schema.Boolean,
  isMythical: Schema.Boolean,
  isNonLegendary: Schema.Boolean,
  isParadox: Schema.Boolean,
  isSubLegendary: Schema.Boolean,
  isUltraBeast: Schema.Boolean,
  name: Schema.NonEmptyString,
  shinyAllowed: Schema.Boolean,
  silhouette: Schema.Int,
  slug: Schema.NonEmptyString,
  spritePath: Schema.NonEmptyString,
  teraAllowed: Schema.Boolean,
  types: Schema.Array(PokemonTypeName),
  versions: Schema.Array(Schema.String),
});

export type PokemonCardValue = typeof PokemonCard.Type;

export const DexSection = Schema.Struct({
  entries: Schema.Array(PokemonCard),
  name: Schema.NonEmptyString,
  slug: Schema.NonEmptyString,
});

export type DexSectionValue = typeof DexSection.Type;

export const TeamMemberSpec = Schema.Struct({
  female: Schema.optionalKey(Schema.Boolean),
  shiny: Schema.optionalKey(Schema.Boolean),
  slug: Schema.NonEmptyString,
  teraType: Schema.optionalKey(PokemonTypeName),
});

export type TeamMemberSpecValue = typeof TeamMemberSpec.Type;

export const TeamFilters = Schema.Struct({
  colors: Schema.optionalKey(Schema.Array(PokemonColor)),
  evolutionStages: Schema.optionalKey(Schema.Array(EvolutionStage)),
  excludeTypes: Schema.optionalKey(Schema.Array(PokemonTypeName)),
  experienceGroups: Schema.optionalKey(Schema.Array(ExperienceGroup)),
  generations: Schema.optionalKey(Schema.Array(Schema.Int)),
  hms: Schema.optionalKey(Schema.Array(Schema.String)),
  includeMiscForms: Schema.optionalKey(Schema.Boolean),
  includeTypes: Schema.optionalKey(Schema.Array(PokemonTypeName)),
  query: Schema.optionalKey(Schema.String),
  silhouettes: Schema.optionalKey(Schema.Array(Schema.Int)),
  tags: Schema.optionalKey(Schema.Array(PokemonTagFilter)),
  versions: Schema.optionalKey(Schema.Array(Schema.String)),
});

export type TeamFiltersValue = typeof TeamFilters.Type;

export const TypeTally = Schema.Struct({
  coverageSlugs: Schema.Array(Schema.String),
  defenseNet: Schema.Int,
  defenseWarning: Schema.Boolean,
  immuneSlugs: Schema.Array(Schema.String),
  offenseWarning: Schema.Boolean,
  resistSlugs: Schema.Array(Schema.String),
  type: PokemonTypeName,
  weakSlugs: Schema.Array(Schema.String),
});

export type TypeTallyValue = typeof TypeTally.Type;

export const HmCoverageEntry = Schema.Struct({
  coveredBy: Schema.Array(Schema.String),
  label: Schema.NonEmptyString,
  move: Schema.NonEmptyString,
});

export type HmCoverageEntryValue = typeof HmCoverageEntry.Type;

export const TeamAnalysis = Schema.Struct({
  coverageScore: Schema.Finite,
  defensiveWarnings: Schema.Array(PokemonTypeName),
  game: Schema.NonEmptyString,
  hmCoverage: Schema.Array(HmCoverageEntry),
  memberCount: Schema.Int,
  offensiveWarnings: Schema.Array(PokemonTypeName),
  tallies: Schema.Array(TypeTally),
  uncoveredHms: Schema.Array(Schema.String),
});

export type TeamAnalysisValue = typeof TeamAnalysis.Type;

export const SavedTeam = Schema.Struct({
  createdAtIso: Schema.NonEmptyString,
  game: Schema.NonEmptyString,
  id: Schema.NonEmptyString,
  members: Schema.Array(TeamMemberSpec),
  notes: Schema.optionalKey(Schema.String),
  shareHash: Schema.NonEmptyString,
  title: Schema.NonEmptyString,
});

export type SavedTeamValue = typeof SavedTeam.Type;

export { InvalidShareHashError } from "./errors/invalid-share-hash-error.js";

export { InvalidTeamError } from "./errors/invalid-team-error.js";

export { SavedTeamNotFoundError } from "./errors/saved-team-not-found-error.js";

export { TeamVaultUnavailableError } from "./errors/team-vault-unavailable-error.js";

export { UnknownFlagError } from "./errors/unknown-flag-error.js";

export { UnknownGameError } from "./errors/unknown-game-error.js";

export { UnknownPokemonError } from "./errors/unknown-pokemon-error.js";
