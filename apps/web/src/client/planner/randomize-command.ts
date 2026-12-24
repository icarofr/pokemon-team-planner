import { MAX_TEAM_SIZE, TeamFilters } from "@poketeam/core/planner-client";
import { Effect, Schema } from "effect";
import { Command } from "effect/ui";

import { PlannerRpc } from "../rpc.js";
import { PlannerMessage } from "./message.js";

export class RandomizeTeamCmd extends Command.Service<RandomizeTeamCmd>()(
  "planner/RandomizeTeam",
  {
    args: {
      filters: TeamFilters,
      game: Schema.NonEmptyString,
      preferTypeDiversity: Schema.Boolean,
    },
    success: Schema.Union([
      PlannerMessage.cases.RandomizedTeam,
      PlannerMessage.cases.FailedRandomize,
    ]),
  }
) {
  static readonly layer = this.toLayer(
    Effect.gen(function* makeRandomize() {
      const rpc = yield* PlannerRpc;

      return ({ filters, game, preferTypeDiversity }) =>
        rpc
          .randomizeTeam({
            count: MAX_TEAM_SIZE,
            filters,
            game,
            preferTypeDiversity,
          })
          .pipe(
            Effect.match({
              onFailure: (error) =>
                PlannerMessage.FailedRandomize({ message: String(error) }),
              onSuccess: (result) =>
                PlannerMessage.RandomizedTeam({ members: result.members }),
            })
          );
    })
  );
}
