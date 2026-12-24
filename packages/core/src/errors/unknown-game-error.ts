import { Schema } from "effect";

export class UnknownGameError extends Schema.TaggedError<
  UnknownGameError,
  { readonly brand: unique symbol }
>()("UnknownGameError", {
  availableGames: Schema.Array(Schema.String),
  game: Schema.String,
}) {}
