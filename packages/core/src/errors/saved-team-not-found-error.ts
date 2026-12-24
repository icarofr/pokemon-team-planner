import { Schema } from "effect";

export class SavedTeamNotFoundError extends Schema.TaggedError<
  SavedTeamNotFoundError,
  { readonly brand: unique symbol }
>()("SavedTeamNotFoundError", {
  id: Schema.String,
}) {}
