import { Schema } from "effect";

export class UnknownGameError extends Schema.TaggedError<UnknownGameError>()(
  "UnknownGameError",
  {
    availableGames: Schema.Array(Schema.String),
    game: Schema.String,
  }
) {}
