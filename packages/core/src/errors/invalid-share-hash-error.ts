import { Schema } from "effect";

export class InvalidShareHashError extends Schema.TaggedError<
  InvalidShareHashError,
  { readonly brand: unique symbol }
>()("InvalidShareHashError", {
  hash: Schema.String,
  reason: Schema.NonEmptyString,
}) {}
