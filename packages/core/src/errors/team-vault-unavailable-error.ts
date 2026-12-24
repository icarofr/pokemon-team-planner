import { Schema } from "effect";

export class TeamVaultUnavailableError extends Schema.TaggedError<
  TeamVaultUnavailableError,
  { readonly brand: unique symbol }
>()("TeamVaultUnavailableError", {
  reason: Schema.NonEmptyString,
}) {}
