import { Schema } from "effect";

export class InvalidShareHashError extends Schema.TaggedError<InvalidShareHashError>()(
  "InvalidShareHashError",
  {
    hash: Schema.String,
    reason: Schema.NonEmptyString,
  }
) {}
