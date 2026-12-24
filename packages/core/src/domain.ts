export { analyzeTeamForGame, computeTypeProfile } from "./analysis.js";

export type { MemberTypeProfile } from "./analysis.js";

export {
  extractGameDataSlice,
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
} from "./catalog.js";

export type {
  GameDataSliceValue,
  GenerationTypeChart,
  TypeChartEntry,
} from "./catalog.js";

export {
  filterDexSections,
  matchesPokemonFilters,
  normalizeSearchText,
} from "./filter.js";

export { pickRandomTeam } from "./randomizer.js";

export {
  ALL_POKEMON_TYPES,
  DexSection,
  EVOLUTION_STAGES,
  EXPERIENCE_GROUPS,
  EvolutionStage,
  ExperienceGroup,
  GENDER_CODES,
  GameSummary,
  GameVersion,
  GenderCode,
  HmCoverageEntry,
  InvalidShareHashError,
  InvalidTeamError,
  POKEMON_COLORS,
  POKEMON_TAG_FILTERS,
  PokemonCard,
  PokemonColor,
  PokemonTagFilter,
  PokemonTypeName,
  SavedTeam,
  SavedTeamNotFoundError,
  TeamAnalysis,
  TeamFilters,
  TeamMemberSpec,
  TeamVaultUnavailableError,
  TypeTally,
  UnknownFlagError,
  UnknownGameError,
  UnknownPokemonError,
} from "./schema.js";

export type {
  DexSectionValue,
  EvolutionStageValue,
  ExperienceGroupValue,
  GameSummaryValue,
  GameVersionValue,
  GenderCodeValue,
  HmCoverageEntryValue,
  PokemonCardValue,
  PokemonColorValue,
  PokemonTagFilterValue,
  PokemonTypeNameValue,
  SavedTeamValue,
  TeamAnalysisValue,
  TeamFiltersValue,
  TeamMemberSpecValue,
  TypeTallyValue,
} from "./schema.js";

export { decodeTeamHash, encodeTeamHash } from "./share-codec.js";

export type { DecodedTeamHash } from "./share-codec.js";

export {
  MAX_TEAM_SIZE,
  transferVersionTag,
  VERSION_UNIVERSAL_TAG,
} from "./text.js";

export { saveValidatedTeam, validateTeamForGame } from "./validation.js";

export type { SaveValidatedTeamInput } from "./validation.js";
