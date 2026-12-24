export {
  analyzeTeam,
  capabilities,
  decodeTeamUrl,
  deleteSavedTeam,
  encodeTeamUrl,
  getFlag,
  getPokemon,
  getSavedTeam,
  listDex,
  listFlags,
  listGames,
  listSavedTeams,
  publicWebCapabilities,
  randomizeTeam,
  saveTeam,
} from "./capabilities.js";

export { DEFAULT_PUBLIC_ORIGIN, PlannerConfig } from "./config.js";

export { ConfigService } from "./config-service.js";

export type { ConfigValues, ServiceClass } from "./config-service.js";

export {
  analyzeTeamContract,
  decodeTeamUrlContract,
  deleteSavedTeamContract,
  encodeTeamUrlContract,
  getFlagContract,
  getPokemonContract,
  getSavedTeamContract,
  listDexContract,
  listFlagsContract,
  listGamesContract,
  listSavedTeamsContract,
  publicWebContracts,
  randomizeTeamContract,
  saveTeamContract,
} from "./contracts.js";

export {
  ALL_POKEMON_TYPES,
  analyzeTeamForGame,
  computeTypeProfile,
  decodeTeamHash,
  DexSection,
  encodeTeamHash,
  EVOLUTION_STAGES,
  EvolutionStage,
  EXPERIENCE_GROUPS,
  ExperienceGroup,
  filterDexSections,
  formatHmLabel,
  formatSpritePath,
  GameSummary,
  GameVersion,
  GENDER_CODES,
  GenderCode,
  getDexSectionsForGame,
  getFixedTeraType,
  getGameSummary,
  getGlobalPokemonCard,
  getPokemonForGame,
  getPokemonMapForGame,
  getTypeChartForGeneration,
  HmCoverageEntry,
  InvalidShareHashError,
  InvalidTeamError,
  listAllGames,
  matchesPokemonFilters,
  normalizeSearchText,
  pickRandomTeam,
  POKEMON_COLORS,
  POKEMON_TAG_FILTERS,
  PokemonCard,
  PokemonColor,
  PokemonTagFilter,
  PokemonTypeName,
  resolveNumericOrSlug,
  SavedTeam,
  SavedTeamNotFoundError,
  TeamAnalysis,
  TeamFilters,
  TeamMemberSpec,
  TeamVaultUnavailableError,
  TypeTally,
  UNKNOWN_SPRITE_PATH,
  UnknownFlagError,
  UnknownGameError,
  UnknownPokemonError,
  validateTeamForGame,
} from "./domain.js";

export type {
  DecodedTeamHash,
  DexSectionValue,
  EvolutionStageValue,
  ExperienceGroupValue,
  GameSummaryValue,
  GameVersionValue,
  GenderCodeValue,
  GenerationTypeChart,
  HmCoverageEntryValue,
  MemberTypeProfile,
  PokemonCardValue,
  PokemonColorValue,
  PokemonTagFilterValue,
  PokemonTypeNameValue,
  SavedTeamValue,
  TeamAnalysisValue,
  TeamFiltersValue,
  TeamMemberSpecValue,
  TypeChartEntry,
  TypeTallyValue,
} from "./domain.js";

export {
  analysisOutcome,
  analyzeTeamMachine,
  runAnalyzeTeamMachine,
} from "./planner-machine.js";

export type {
  AnalysisMachineError,
  AnalysisOutcome,
} from "./planner-machine.js";

export {
  EventSink,
  FeatureFlags,
  FLAG_BY_NAME,
  FlagDeclaration,
  PLANNER_FLAGS,
  PlannerEvent,
  PlannerEventKind,
  TeamVault,
} from "./ports.js";

export type {
  FlagDeclarationValue,
  PlannerEventKindValue,
  PlannerEventValue,
  SaveTeamInput,
} from "./ports.js";
