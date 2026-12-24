import {
  encodeTeamHash,
  TeamMemberSpec,
  validateTeamForGame,
} from "@poketeam/core/planner-client";
import { TeamVault } from "@poketeam/core/ports";
import { Effect, Schema } from "effect";
import { Command } from "effect/ui";

import { PlannerMessage } from "./message.js";

export class SaveTeamCmd extends Command.Service<SaveTeamCmd>()(
  "planner/SaveTeam",
  {
    args: {
      game: Schema.NonEmptyString,
      members: Schema.Array(TeamMemberSpec),
      notes: Schema.optionalKey(Schema.String),
      title: Schema.NonEmptyString,
    },
    success: Schema.Union([
      PlannerMessage.cases.SavedTeamSucceeded,
      PlannerMessage.cases.FailedSaveTeam,
    ]),
  }
) {
  static readonly layer = this.toLayer(
    Effect.gen(function* makeSaveTeam() {
      const vault = yield* TeamVault;

      return ({ game, members, notes, title }) => {
        const trimmedNotes = notes?.trim() ?? "";

        return Effect.gen(function* runSaveTeam() {
          const validatedGame = yield* validateTeamForGame(game, members);
          const shareHash = encodeTeamHash(validatedGame.slug, members);

          const input =
            trimmedNotes.length === 0
              ? {
                  game: validatedGame.slug,
                  members,
                  shareHash,
                  title,
                }
              : {
                  game: validatedGame.slug,
                  members,
                  notes: trimmedNotes,
                  shareHash,
                  title,
                };

          return yield* vault.save(input);
        }).pipe(
          Effect.match({
            onFailure: (error) =>
              PlannerMessage.FailedSaveTeam({ message: String(error) }),
            onSuccess: (team) => PlannerMessage.SavedTeamSucceeded({ team }),
          })
        );
      };
    })
  );
}
