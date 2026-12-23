import { defineContract } from "@poketeam/capability/contract";
import { Schema } from "effect";

import { FlagDeclaration } from "./flags-port.js";
import {
  DexSection,
  GameSummary,
  InvalidShareHashError,
  InvalidTeamError,
  PokemonCard,
  SavedTeam,
  SavedTeamNotFoundError,
  TeamAnalysis,
  TeamFilters,
  TeamMemberSpec,
  TeamVaultUnavailableError,
  UnknownFlagError,
  UnknownGameError,
  UnknownPokemonError,
} from "./schema.js";

export const ListGamesOutput = Schema.Struct({
  games: Schema.Array(GameSummary),
  total: Schema.Int,
});

export const listGamesContract = defineContract("listGames", {
  annotations: {
    destructive: false,
    idempotent: true,
    openWorld: false,
    readOnly: true,
    title: "List Mainline Pokémon Games",
  },
  description:
    "List all supported mainline and spin-off Pokémon games with generation, version, mega, Gigantamax, Tera, and HM metadata.",
  failure: Schema.Never,
  guide: {
    example: {},
    job: "List available Pokémon games to plan a team for",
  },
  http: { method: "POST", path: "/listGames" },
  input: Schema.Struct({
    generation: Schema.optionalKey(Schema.Int),
  }),
  output: ListGamesOutput,
});

export const ListDexOutput = Schema.Struct({
  game: GameSummary,
  sections: Schema.Array(DexSection),
  totalPokemon: Schema.Int,
});

export const listDexContract = defineContract("listDex", {
  annotations: {
    destructive: false,
    idempotent: true,
    openWorld: false,
    readOnly: true,
    title: "List Filtered Game Pokédex",
  },
  description:
    "Return the regional and national Pokédex sections for a game, optionally narrowed by search, type, evolution stage, generation, version, tags, color, experience group, shape, or HM filters.",
  failure: UnknownGameError,
  guide: {
    example: { game: "sv" },
    job: "Browse and filter Pokémon available in a specific game",
  },
  http: { method: "POST", path: "/listDex" },
  input: Schema.Struct({
    filters: Schema.optionalKey(TeamFilters),
    game: Schema.NonEmptyString,
    pickedSlugs: Schema.optionalKey(Schema.Array(Schema.String)),
  }),
  output: ListDexOutput,
});

export const getPokemonContract = defineContract("getPokemon", {
  annotations: {
    destructive: false,
    idempotent: true,
    openWorld: false,
    readOnly: true,
    title: "Inspect Pokémon Entry",
  },
  description:
    "Inspect a single Pokémon form by slug in a specific game context (or Pokémon HOME by default).",
  failure: Schema.Union([UnknownGameError, UnknownPokemonError]),
  guide: {
    example: { game: "sv", slug: "sprigatito" },
    job: "Read metadata, types, sprite path, and HM eligibility for one Pokémon",
  },
  http: { method: "POST", path: "/getPokemon" },
  input: Schema.Struct({
    game: Schema.optionalKey(Schema.NonEmptyString),
    slug: Schema.NonEmptyString,
  }),
  output: PokemonCard,
});

export const analyzeTeamContract = defineContract("analyzeTeam", {
  annotations: {
    destructive: false,
    idempotent: true,
    openWorld: false,
    readOnly: true,
    title: "Analyze Team Coverage and Weaknesses",
  },
  description:
    "Compute generation-accurate defensive weaknesses, resistances, immunities, offensive STAB coverage, Terastallize overrides, and HM coverage for a team of up to six Pokémon.",
  failure: Schema.Union([
    UnknownGameError,
    UnknownPokemonError,
    InvalidTeamError,
  ]),
  guide: {
    example: {
      game: "sv",
      members: [{ slug: "meowscarada" }, { slug: "skeledirge" }],
    },
    job: "Analyze a Pokémon team's defensive balance, STAB coverage, and HM coverage",
  },
  http: { method: "POST", path: "/analyzeTeam" },
  input: Schema.Struct({
    game: Schema.NonEmptyString,
    members: Schema.Array(TeamMemberSpec),
  }),
  output: TeamAnalysis,
});

export const RandomizeTeamOutput = Schema.Struct({
  analysis: TeamAnalysis,
  game: Schema.NonEmptyString,
  members: Schema.Array(TeamMemberSpec),
  shareHash: Schema.NonEmptyString,
});

export const randomizeTeamContract = defineContract("randomizeTeam", {
  annotations: {
    destructive: false,
    idempotent: false,
    openWorld: false,
    readOnly: true,
    title: "Randomize Pokémon Team",
  },
  description:
    "Generate a legal party of up to six unique Pokémon for a game, respecting active filters and optional type-diversity preference.",
  failure: Schema.Union([UnknownGameError, InvalidTeamError]),
  guide: {
    example: { count: 6, game: "sv", preferTypeDiversity: true },
    job: "Roll a random legal team for a game",
  },
  http: { method: "POST", path: "/randomizeTeam" },
  input: Schema.Struct({
    count: Schema.optionalKey(Schema.Int),
    filters: Schema.optionalKey(TeamFilters),
    game: Schema.NonEmptyString,
    preferTypeDiversity: Schema.optionalKey(Schema.Boolean),
    seed: Schema.optionalKey(Schema.Int),
  }),
  output: RandomizeTeamOutput,
});

export const EncodeTeamUrlOutput = Schema.Struct({
  hash: Schema.NonEmptyString,
  path: Schema.NonEmptyString,
});

export const encodeTeamUrlContract = defineContract("encodeTeamUrl", {
  annotations: {
    destructive: false,
    idempotent: true,
    openWorld: false,
    readOnly: true,
    title: "Encode Shareable Team URL",
  },
  description:
    "Encode a game and team roster (including shiny, gender, and Tera modifiers) into a compact shareable URL hash.",
  failure: Schema.Union([UnknownGameError, InvalidTeamError]),
  guide: {
    example: { game: "sv", members: [{ slug: "sprigatito" }] },
    job: "Create a shareable URL hash for a team",
  },
  http: { method: "POST", path: "/encodeTeamUrl" },
  input: Schema.Struct({
    game: Schema.NonEmptyString,
    members: Schema.Array(TeamMemberSpec),
  }),
  output: EncodeTeamUrlOutput,
});

export const DecodeTeamUrlOutput = Schema.Struct({
  game: Schema.NonEmptyString,
  members: Schema.Array(TeamMemberSpec),
});

export const decodeTeamUrlContract = defineContract("decodeTeamUrl", {
  annotations: {
    destructive: false,
    idempotent: true,
    openWorld: false,
    readOnly: true,
    title: "Decode Shareable Team URL",
  },
  description:
    "Decode a shareable team URL hash (both classic OG `#sv+sprigatito+fuecoco` and modifier syntax) into a validated game and member roster.",
  failure: InvalidShareHashError,
  guide: {
    example: { hash: "#sv+sprigatito+fuecoco+quaxly" },
    job: "Parse a shared team URL hash",
  },
  http: { method: "POST", path: "/decodeTeamUrl" },
  input: Schema.Struct({
    hash: Schema.NonEmptyString,
  }),
  output: DecodeTeamUrlOutput,
});

export const saveTeamContract = defineContract("saveTeam", {
  annotations: {
    destructive: false,
    idempotent: false,
    openWorld: false,
    readOnly: false,
    title: "Save Team to Vault",
  },
  description:
    "Persist a named Pokémon team in the Team Vault cartridge and return its saved record and shareable hash.",
  failure: Schema.Union([
    UnknownGameError,
    UnknownPokemonError,
    InvalidTeamError,
    TeamVaultUnavailableError,
  ]),
  guide: {
    example: {
      game: "sv",
      members: [{ slug: "meowscarada" }],
      title: "Paldea Story Run",
    },
    job: "Save a planned team to the Team Vault cartridge",
  },
  http: { method: "POST", path: "/saveTeam" },
  input: Schema.Struct({
    game: Schema.NonEmptyString,
    members: Schema.Array(TeamMemberSpec),
    notes: Schema.optionalKey(Schema.String),
    title: Schema.NonEmptyString,
  }),
  output: SavedTeam,
});

export const getSavedTeamContract = defineContract("getSavedTeam", {
  annotations: {
    destructive: false,
    idempotent: true,
    openWorld: false,
    readOnly: true,
    title: "Get Saved Team",
  },
  description: "Fetch one saved team from the Team Vault cartridge by its id.",
  failure: Schema.Union([SavedTeamNotFoundError, TeamVaultUnavailableError]),
  guide: {
    example: { id: "team_1" },
    job: "Load one saved team by id",
  },
  http: { method: "POST", path: "/getSavedTeam" },
  input: Schema.Struct({
    id: Schema.NonEmptyString,
  }),
  output: SavedTeam,
});

export const ListSavedTeamsOutput = Schema.Struct({
  teams: Schema.Array(SavedTeam),
});

export const listSavedTeamsContract = defineContract("listSavedTeams", {
  annotations: {
    destructive: false,
    idempotent: true,
    openWorld: false,
    readOnly: true,
    title: "List Saved Teams",
  },
  description:
    "List saved teams stored in the Team Vault cartridge, optionally filtered by game slug.",
  failure: TeamVaultUnavailableError,
  guide: {
    example: {},
    job: "List saved teams in the vault",
  },
  http: { method: "POST", path: "/listSavedTeams" },
  input: Schema.Struct({
    game: Schema.optionalKey(Schema.NonEmptyString),
  }),
  output: ListSavedTeamsOutput,
});

export const DeleteSavedTeamOutput = Schema.Struct({
  deleted: Schema.Boolean,
  id: Schema.NonEmptyString,
});

export const deleteSavedTeamContract = defineContract("deleteSavedTeam", {
  annotations: {
    destructive: true,
    idempotent: false,
    openWorld: false,
    readOnly: false,
    title: "Delete Saved Team",
  },
  description: "Delete a saved team by id from the Team Vault cartridge.",
  failure: Schema.Union([SavedTeamNotFoundError, TeamVaultUnavailableError]),
  guide: {
    example: { id: "team_1" },
    job: "Remove a saved team from the vault",
  },
  http: { method: "POST", path: "/deleteSavedTeam" },
  input: Schema.Struct({
    id: Schema.NonEmptyString,
  }),
  output: DeleteSavedTeamOutput,
});

export const ListFlagsOutput = Schema.Struct({
  flags: Schema.Array(FlagDeclaration),
});

export const listFlagsContract = defineContract("listFlags", {
  annotations: {
    destructive: false,
    idempotent: true,
    openWorld: false,
    readOnly: true,
    title: "List Feature Flags",
  },
  description:
    "List all declared planner feature flags, their defaults, owners, and removal dates.",
  failure: Schema.Never,
  guide: {
    example: {},
    job: "Inspect active planner feature flag declarations",
  },
  http: { method: "POST", path: "/listFlags" },
  input: Schema.Struct({}),
  output: ListFlagsOutput,
});

export const GetFlagOutput = Schema.Struct({
  enabled: Schema.Boolean,
  name: Schema.NonEmptyString,
});

export const getFlagContract = defineContract("getFlag", {
  annotations: {
    destructive: false,
    idempotent: true,
    openWorld: false,
    readOnly: true,
    title: "Evaluate Feature Flag",
  },
  description:
    "Evaluate one declared feature flag for an optional subject identifier.",
  failure: UnknownFlagError,
  guide: {
    example: { name: "dragAndDropReorder" },
    job: "Evaluate one planner feature flag",
  },
  http: { method: "POST", path: "/getFlag" },
  input: Schema.Struct({
    name: Schema.NonEmptyString,
    subject: Schema.optionalKey(Schema.String),
  }),
  output: GetFlagOutput,
});

export const browserRpcContracts = [
  listGamesContract,
  listDexContract,
  getPokemonContract,
  analyzeTeamContract,
  randomizeTeamContract,
  encodeTeamUrlContract,
  decodeTeamUrlContract,
  saveTeamContract,
  getSavedTeamContract,
  listSavedTeamsContract,
  deleteSavedTeamContract,
  listFlagsContract,
  getFlagContract,
] as const;

export const readOnlyContracts = [
  listGamesContract,
  listDexContract,
  getPokemonContract,
  analyzeTeamContract,
  randomizeTeamContract,
  encodeTeamUrlContract,
  decodeTeamUrlContract,
  getSavedTeamContract,
  listSavedTeamsContract,
  listFlagsContract,
  getFlagContract,
] as const;
