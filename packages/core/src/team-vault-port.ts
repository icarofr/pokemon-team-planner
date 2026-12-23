import { Context } from "effect";
import type { Effect } from "effect";

import type {
  SavedTeamNotFoundError,
  SavedTeamValue,
  TeamMemberSpecValue,
  TeamVaultUnavailableError,
} from "./schema.js";

export interface SaveTeamInput {
  readonly game: string;
  readonly members: readonly TeamMemberSpecValue[];
  readonly notes?: string | undefined;
  readonly shareHash: string;
  readonly title: string;
}

export class TeamVault extends Context.Service<
  TeamVault,
  {
    readonly delete: (
      id: string
    ) => Effect.Effect<
      void,
      SavedTeamNotFoundError | TeamVaultUnavailableError
    >;
    readonly get: (
      id: string
    ) => Effect.Effect<
      SavedTeamValue,
      SavedTeamNotFoundError | TeamVaultUnavailableError
    >;
    readonly list: (
      game?: string
    ) => Effect.Effect<readonly SavedTeamValue[], TeamVaultUnavailableError>;
    readonly save: (
      input: SaveTeamInput
    ) => Effect.Effect<SavedTeamValue, TeamVaultUnavailableError>;
  }
>()("@poketeam/core/team-vault-port/TeamVault") {}
