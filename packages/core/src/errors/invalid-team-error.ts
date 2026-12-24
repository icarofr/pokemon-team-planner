import { Schema } from "effect";

export class InvalidTeamError extends Schema.TaggedError<
  InvalidTeamError,
  { readonly brand: unique symbol }
>()("InvalidTeamError", {
  reason: Schema.NonEmptyString,
}) {}
