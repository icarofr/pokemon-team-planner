import { Schema } from "effect";

export class TeamVaultUnavailableError extends Schema.TaggedError<TeamVaultUnavailableError>()(
  "TeamVaultUnavailableError",
  {
    reason: Schema.NonEmptyString,
  }
) {}
