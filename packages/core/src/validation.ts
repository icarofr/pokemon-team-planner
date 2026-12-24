import { Effect } from "effect";

import {
  getGameSummary,
  getPokemonMapForGame,
  listAllGames,
} from "./catalog-compiler.js";
import {
  InvalidTeamError,
  UnknownGameError,
  UnknownPokemonError,
} from "./schema.js";
import type { GameSummaryValue, TeamMemberSpecValue } from "./schema.js";

export const validateTeamForGame = Effect.fn("planner.validateTeamForGame")(
  function* validateTeamForGame(
    gameSlug: string,
    members: readonly TeamMemberSpecValue[]
  ) {
    const game = getGameSummary(gameSlug);
    const dexMap = getPokemonMapForGame(gameSlug);

    if (game === undefined || dexMap === undefined) {
      return yield* new UnknownGameError({
        availableGames: listAllGames().map((item) => item.slug),
        game: gameSlug,
      });
    }

    if (members.length > 6) {
      return yield* new InvalidTeamError({
        reason: `A team can hold at most 6 Pokémon, received ${members.length}.`,
      });
    }

    const seen = new Set<string>();

    for (const member of members) {
      if (seen.has(member.slug)) {
        return yield* new InvalidTeamError({
          reason: `Duplicate Pokémon slug "${member.slug}" in team.`,
        });
      }

      seen.add(member.slug);

      if (!dexMap.has(member.slug)) {
        return yield* new UnknownPokemonError({
          game: game.slug,
          slug: member.slug,
        });
      }
    }

    const validated: GameSummaryValue = game;

    return validated;
  }
);
