import { Schema } from "effect";

export class UnknownFlagError extends Schema.TaggedError<
  UnknownFlagError,
  { readonly brand: unique symbol }
>()("UnknownFlagError", {
  flag: Schema.String,
}) {}
