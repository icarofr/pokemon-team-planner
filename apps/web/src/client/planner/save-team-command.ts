import { TeamMemberSpec } from "@poketeam/core/domain";
import { Effect, Schema } from "effect";
import { Command } from "effect/ui";

import { PlannerRpc } from "../rpc.js";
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
      const rpc = yield* PlannerRpc;

      return ({ game, members, notes, title }) => {
        const trimmedNotes = notes?.trim() ?? "";

        const payload =
          trimmedNotes.length === 0
            ? { game, members, title }
            : { game, members, notes: trimmedNotes, title };

        return rpc.saveTeam(payload).pipe(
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
