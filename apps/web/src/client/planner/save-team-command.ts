import {
  saveValidatedTeam,
  TeamMemberSpec,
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
      PlannerMessage.cases.SavedTeam,
      PlannerMessage.cases.FailedSaveTeam,
    ]),
  }
) {
  static readonly layer = this.toLayer(
    Effect.gen(function* makeSaveTeam() {
      const vault = yield* TeamVault;

      return ({ game, members, notes, title }) =>
        saveValidatedTeam({ game, members, notes, title }).pipe(
          Effect.provideService(TeamVault, vault),
          Effect.match({
            onFailure: (error) =>
              PlannerMessage.FailedSaveTeam({ message: String(error) }),
            onSuccess: (team) => PlannerMessage.SavedTeam({ team }),
          })
        );
    })
  );
}
