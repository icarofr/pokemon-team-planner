import { TeamVault } from "@poketeam/core/ports";
import { Effect, Schema } from "effect";
import { Command } from "effect/ui";

import { PlannerMessage } from "./message.js";

export class DeleteSavedTeamCmd extends Command.Service<DeleteSavedTeamCmd>()(
  "planner/DeleteSavedTeam",
  {
    args: { id: Schema.NonEmptyString },
    success: Schema.Union([
      PlannerMessage.cases.DeletedSavedTeam,
      PlannerMessage.cases.DeletedSavedTeamFailed,
    ]),
  }
) {
  static readonly layer = this.toLayer(
    Effect.gen(function* makeDeleteSavedTeam() {
      const vault = yield* TeamVault;

      return ({ id }) =>
        vault.delete(id).pipe(
          Effect.match({
            onFailure: (error) =>
              PlannerMessage.DeletedSavedTeamFailed({
                message: String(error),
              }),
            onSuccess: () => PlannerMessage.DeletedSavedTeam({ id }),
          })
        );
    })
  );
}
