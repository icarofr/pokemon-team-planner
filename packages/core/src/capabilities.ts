import { CurrentSurface } from "@poketeam/capability/authorize";
import { implement } from "@poketeam/capability/implement";
import { Clock, Effect, Option, Random } from "effect";

import { analyzeTeamForGame } from "./analysis.js";
import {
  getDexSectionsForGame,
  getGameSummary,
  getPokemonForGame,
  getPokemonMapForGame,
  listAllGames,
} from "./catalog.js";
import {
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
  randomizeTeamContract,
  saveTeamContract,
} from "./contracts.js";
import { EventSink } from "./event-sink-port.js";
import { filterDexSections } from "./filter.js";
import { FeatureFlags } from "./flags-port.js";
import { runAnalyzeTeamMachine } from "./planner-machine.js";
import { pickRandomTeam } from "./randomizer.js";
import {
  InvalidShareHashError,
  InvalidTeamError,
  UnknownGameError,
  UnknownPokemonError,
} from "./schema.js";
import { decodeTeamHash, encodeTeamHash } from "./share-codec.js";
import { TeamVault } from "./team-vault-port.js";

const unknownGame = (game: string) =>
  new UnknownGameError({
    availableGames: listAllGames().map((item) => item.slug),
    game,
  });

export const listGames = implement(
  listGamesContract,
  Effect.fn("planner.listGames")((input) => {
    const all = listAllGames();

    const games =
      input.generation === undefined
        ? all
        : all.filter((item) => item.gen === input.generation);

    return Effect.succeed({ games, total: games.length });
  })
);

export const listDex = implement(
  listDexContract,
  Effect.fn("planner.listDex")(function* listDexHandler(input) {
    const game = getGameSummary(input.game);
    const sections = getDexSectionsForGame(input.game);

    if (game === undefined || sections === undefined) {
      return yield* Effect.fail(unknownGame(input.game));
    }

    const picked =
      input.pickedSlugs === undefined ? undefined : new Set(input.pickedSlugs);

    const filtered = filterDexSections(
      sections,
      game,
      input.filters ?? {},
      picked
    );

    let totalPokemon = 0;

    for (const section of filtered) {
      totalPokemon += section.entries.length;
    }

    const sink = yield* EventSink;
    const surface = yield* CurrentSurface;
    const now = yield* Clock.currentTimeMillis;

    yield* sink.record({
      game: game.slug,
      kind: "dex.filtered",
      surface,
      timestampMs: now,
    });

    return {
      game,
      sections: filtered,
      totalPokemon,
    };
  })
);

export const getPokemon = implement(
  getPokemonContract,
  Effect.fn("planner.getPokemon")(function* getPokemonHandler(input) {
    const gameSlug = input.game ?? "home";
    const game = getGameSummary(gameSlug);

    if (game === undefined) {
      return yield* Effect.fail(unknownGame(gameSlug));
    }

    const card = getPokemonForGame(gameSlug, input.slug);

    if (card === undefined) {
      return yield* Effect.fail(
        new UnknownPokemonError({ game: gameSlug, slug: input.slug })
      );
    }

    return card;
  })
);

export const analyzeTeam = implement(
  analyzeTeamContract,
  Effect.fn("planner.analyzeTeam")(function* analyzeTeamHandler(input) {
    const surface = yield* CurrentSurface;

    return yield* runAnalyzeTeamMachine({
      game: input.game,
      members: input.members,
      surface,
    });
  })
);

export const randomizeTeam = implement(
  randomizeTeamContract,
  Effect.fn("planner.randomizeTeam")(function* randomizeTeamHandler(input) {
    const game = getGameSummary(input.game);

    if (game === undefined) {
      return yield* Effect.fail(unknownGame(input.game));
    }

    const flags = yield* FeatureFlags;

    const smartDefault = yield* flags
      .get("smartRandomizer")
      .pipe(Effect.orElseSucceed(() => true));

    const seed = input.seed ?? (yield* Random.nextIntBetween(1, 2_147_483_647));

    const members = pickRandomTeam({
      count: input.count,
      filters: input.filters,
      gameSlug: game.slug,
      preferTypeDiversity: input.preferTypeDiversity ?? smartDefault,
      seed,
    });

    const analysis = analyzeTeamForGame(game.slug, members);

    if (analysis === undefined) {
      return yield* Effect.fail(
        new InvalidTeamError({
          reason: `Could not analyze randomized team for "${game.slug}".`,
        })
      );
    }

    const sink = yield* EventSink;
    const surface = yield* CurrentSurface;
    const now = yield* Clock.currentTimeMillis;

    yield* sink.record({
      game: game.slug,
      kind: "team.randomized",
      memberCount: members.length,
      surface,
      timestampMs: now,
    });

    return {
      analysis,
      game: game.slug,
      members,
      shareHash: encodeTeamHash(game.slug, members),
    };
  })
);

export const encodeTeamUrl = implement(
  encodeTeamUrlContract,
  Effect.fn("planner.encodeTeamUrl")(function* encodeTeamUrlHandler(input) {
    const game = getGameSummary(input.game);

    if (game === undefined) {
      return yield* Effect.fail(unknownGame(input.game));
    }

    if (input.members.length > 6) {
      return yield* Effect.fail(
        new InvalidTeamError({
          reason: `A team can hold at most 6 Pokémon, received ${input.members.length}.`,
        })
      );
    }

    const hash = encodeTeamHash(game.slug, input.members);

    return {
      hash,
      path: `/plan/${game.slug}${hash}`,
    };
  })
);

export const decodeTeamUrl = implement(
  decodeTeamUrlContract,
  Effect.fn("planner.decodeTeamUrl")(function* decodeTeamUrlHandler(input) {
    const decoded = decodeTeamHash(input.hash);

    if (Option.isNone(decoded)) {
      return yield* Effect.fail(
        new InvalidShareHashError({
          hash: input.hash,
          reason:
            "Share hash must start with a valid game slug, e.g. #sv+sprigatito+fuecoco.",
        })
      );
    }

    return decoded.value;
  })
);

export const saveTeam = implement(
  saveTeamContract,
  Effect.fn("planner.saveTeam")(function* saveTeamHandler(input) {
    const game = getGameSummary(input.game);
    const dexMap = getPokemonMapForGame(input.game);

    if (game === undefined || dexMap === undefined) {
      return yield* Effect.fail(unknownGame(input.game));
    }

    if (input.members.length > 6) {
      return yield* Effect.fail(
        new InvalidTeamError({
          reason: `A team can hold at most 6 Pokémon, received ${input.members.length}.`,
        })
      );
    }

    for (const member of input.members) {
      if (!dexMap.has(member.slug)) {
        return yield* Effect.fail(
          new UnknownPokemonError({ game: game.slug, slug: member.slug })
        );
      }
    }

    const vault = yield* TeamVault;

    const saved = yield* vault.save({
      game: game.slug,
      members: input.members,
      notes: input.notes,
      shareHash: encodeTeamHash(game.slug, input.members),
      title: input.title,
    });

    const sink = yield* EventSink;
    const surface = yield* CurrentSurface;
    const now = yield* Clock.currentTimeMillis;

    yield* sink.record({
      game: game.slug,
      kind: "team.saved",
      memberCount: saved.members.length,
      surface,
      timestampMs: now,
    });

    return saved;
  })
);

export const getSavedTeam = implement(
  getSavedTeamContract,
  Effect.fn("planner.getSavedTeam")(function* getSavedTeamHandler(input) {
    const vault = yield* TeamVault;

    return yield* vault.get(input.id);
  })
);

export const listSavedTeams = implement(
  listSavedTeamsContract,
  Effect.fn("planner.listSavedTeams")(function* listSavedTeamsHandler(input) {
    const vault = yield* TeamVault;
    const teams = yield* vault.list(input.game);

    return { teams };
  })
);

export const deleteSavedTeam = implement(
  deleteSavedTeamContract,
  Effect.fn("planner.deleteSavedTeam")(function* deleteSavedTeamHandler(input) {
    const vault = yield* TeamVault;
    const existing = yield* vault.get(input.id);

    yield* vault.delete(input.id);

    const sink = yield* EventSink;
    const surface = yield* CurrentSurface;
    const now = yield* Clock.currentTimeMillis;

    yield* sink.record({
      game: existing.game,
      kind: "team.deleted",
      memberCount: existing.members.length,
      surface,
      timestampMs: now,
    });

    return { deleted: true, id: input.id };
  })
);

export const listFlags = implement(
  listFlagsContract,
  Effect.fn("planner.listFlags")(function* listFlagsHandler() {
    const flags = yield* FeatureFlags;
    const list = yield* flags.list();

    return { flags: list };
  })
);

export const getFlag = implement(
  getFlagContract,
  Effect.fn("planner.getFlag")(function* getFlagHandler(input) {
    const flags = yield* FeatureFlags;
    const enabled = yield* flags.get(input.name, input.subject);

    return { enabled, name: input.name };
  })
);

export const capabilities = [
  listGames,
  listDex,
  getPokemon,
  analyzeTeam,
  randomizeTeam,
  encodeTeamUrl,
  decodeTeamUrl,
  saveTeam,
  getSavedTeam,
  listSavedTeams,
  deleteSavedTeam,
  listFlags,
  getFlag,
] as const;

export const readOnlyCapabilities = [
  listGames,
  listDex,
  getPokemon,
  analyzeTeam,
  randomizeTeam,
  encodeTeamUrl,
  decodeTeamUrl,
  getSavedTeam,
  listSavedTeams,
  listFlags,
  getFlag,
] as const;
