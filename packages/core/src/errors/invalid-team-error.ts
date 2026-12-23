import { Schema } from "effect";

export class InvalidTeamError extends Schema.TaggedError<InvalidTeamError>()(
  "InvalidTeamError",
  {
    reason: Schema.NonEmptyString,
  }
) {}
