import { Schema } from "effect";

export class SavedTeamNotFoundError extends Schema.TaggedError<SavedTeamNotFoundError>()(
  "SavedTeamNotFoundError",
  {
    id: Schema.String,
  }
) {}
