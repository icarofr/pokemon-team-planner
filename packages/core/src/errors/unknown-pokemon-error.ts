import { Schema } from "effect";

export class UnknownPokemonError extends Schema.TaggedError<
  UnknownPokemonError,
  { readonly brand: unique symbol }
>()("UnknownPokemonError", {
  game: Schema.optionalKey(Schema.String),
  slug: Schema.String,
}) {}
