import type { SavedTeamValue } from "@poketeam/core/planner-client";
import type { SaveTeamInput } from "@poketeam/core/ports";
import { DateTime, Effect, Random } from "effect";

export const createTeamId = Effect.fn("TeamVault.createId")(
  function* createTeamId(now: DateTime.Utc) {
    const suffix = yield* Random.nextIntBetween(100_000, 999_999);

    return `team_${String(DateTime.toEpochMillis(now))}_${String(suffix)}`;
  }
);

export const buildSavedRecord = (
  id: string,
  createdAtIso: string,
  input: SaveTeamInput
): SavedTeamValue => {
  const base: SavedTeamValue = {
    createdAtIso,
    game: input.game,
    id,
    members: input.members,
    shareHash: input.shareHash,
    title: input.title,
  };

  return input.notes === undefined ? base : { ...base, notes: input.notes };
};
