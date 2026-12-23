import { Effect, Schema } from "effect";
import { Command } from "effect/ui";

import { PlannerRpc } from "../rpc.js";
import { PlannerMessage } from "./message.js";

export class LoadVaultCmd extends Command.Service<LoadVaultCmd>()(
  "planner/LoadVault",
  {
    args: { game: Schema.optionalKey(Schema.NonEmptyString) },
    success: Schema.Union([
      PlannerMessage.cases.LoadedVault,
      PlannerMessage.cases.FailedLoadVault,
    ]),
  }
) {
  static readonly layer = this.toLayer(
    Effect.gen(function* makeLoadVault() {
      const rpc = yield* PlannerRpc;

      return ({ game }) =>
        rpc.listSavedTeams(game === undefined ? {} : { game }).pipe(
          Effect.match({
            onFailure: (error) =>
              PlannerMessage.FailedLoadVault({ message: String(error) }),
            onSuccess: ({ teams }) => PlannerMessage.LoadedVault({ teams }),
          })
        );
    })
  );
}
