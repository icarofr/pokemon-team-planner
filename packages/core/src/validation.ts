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
import { encodeTeamHash } from "./share-codec.js";
import { TeamVault } from "./team-vault-port.js";
import type { SaveTeamInput } from "./team-vault-port.js";
import { MAX_TEAM_SIZE } from "./text.js";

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

    if (members.length > MAX_TEAM_SIZE) {
      return yield* new InvalidTeamError({
        reason: `A team can hold at most ${MAX_TEAM_SIZE} Pokémon, received ${members.length}.`,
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

export interface SaveValidatedTeamInput {
  readonly game: string;
  readonly members: readonly TeamMemberSpecValue[];
  readonly notes?: string | undefined;
  readonly title: string;
}

export const saveValidatedTeam = Effect.fn("planner.saveValidatedTeam")(
  function* saveValidatedTeam(input: SaveValidatedTeamInput) {
    const game = yield* validateTeamForGame(input.game, input.members);
    const vault = yield* TeamVault;
    const trimmedTitle = input.title.trim();
    const trimmedNotes = input.notes?.trim();

    const baseInput: SaveTeamInput = {
      game: game.slug,
      members: input.members,
      shareHash: encodeTeamHash(game.slug, input.members),
      title: trimmedTitle.length > 0 ? trimmedTitle : `${game.name} Squad`,
    };

    const payload: SaveTeamInput =
      trimmedNotes !== undefined && trimmedNotes.length > 0
        ? { ...baseInput, notes: trimmedNotes }
        : baseInput;

    return yield* vault.save(payload);
  }
);
