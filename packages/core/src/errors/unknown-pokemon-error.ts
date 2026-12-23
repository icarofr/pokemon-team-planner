import { Schema } from "effect";

export class UnknownPokemonError extends Schema.TaggedError<UnknownPokemonError>()(
  "UnknownPokemonError",
  {
    game: Schema.optionalKey(Schema.String),
    slug: Schema.String,
  }
) {}
