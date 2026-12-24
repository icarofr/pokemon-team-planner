import {
  SavedTeam,
  SavedTeamNotFoundError,
  TeamVaultUnavailableError,
} from "@poketeam/core/planner-client";
import type { SavedTeamValue } from "@poketeam/core/planner-client";
import { TeamVault } from "@poketeam/core/ports";
import type { SaveTeamInput } from "@poketeam/core/ports";
import { DateTime, Effect, Layer, Random, Schema } from "effect";

export const TEAM_VAULT_STORAGE_KEY = "poketeam.team-vault.v1";

export interface StorageLike {
  readonly getItem: (key: string) => string | null;
  readonly setItem: (key: string, value: string) => void;
}

const BrowserVaultPayload = Schema.Struct({
  teams: Schema.Array(SavedTeam),
  version: Schema.Literal(1),
});

const decodePayload = Schema.decodeUnknownEffect(
  Schema.fromJsonString(BrowserVaultPayload)
);

const encodePayload = Schema.encodeEffect(
  Schema.fromJsonString(BrowserVaultPayload)
);

const emptyPayload: typeof BrowserVaultPayload.Type = {
  teams: [],
  version: 1,
};

const createTeamId = Effect.fn("TeamVault.browser.createId")(
  function* createTeamId(now: DateTime.Utc) {
    const suffix = yield* Random.nextIntBetween(100_000, 999_999);

    return `team_${String(DateTime.toEpochMillis(now))}_${String(suffix)}`;
  }
);

const buildSavedRecord = (
  id: string,
  createdAtIso: string,
  input: SaveTeamInput
): SavedTeamValue => {
  const base: SavedTeamValue = {
    createdAtIso,
    game: input.game,
    id,
    members: input.members,
    shareHash: input.shareHash,
    title: input.title,
  };

  return input.notes === undefined ? base : { ...base, notes: input.notes };
};

export const makeBrowserTeamVault = (
  storage: StorageLike,
  storageKey = TEAM_VAULT_STORAGE_KEY
) => {
  const readPayload = Effect.fn("TeamVault.browser.readPayload")(
    function* readPayload() {
      const raw = yield* Effect.try({
        catch: (cause) =>
          new TeamVaultUnavailableError({
            reason: `Browser storage read failed: ${String(cause)}`,
          }),
        try: () => storage.getItem(storageKey),
      });

      if (raw === null || raw.trim().length === 0) {
        return emptyPayload;
      }

      return yield* decodePayload(raw).pipe(
        Effect.orElseSucceed(() => emptyPayload)
      );
    }
  );

  const writePayload = Effect.fn("TeamVault.browser.writePayload")(
    function* writePayload(payload: typeof BrowserVaultPayload.Type) {
      const serialized = yield* encodePayload(payload).pipe(
        Effect.mapError(
          (cause) =>
            new TeamVaultUnavailableError({
              reason: `Browser storage encode failed: ${String(cause)}`,
            })
        )
      );

      yield* Effect.try({
        catch: (cause) =>
          new TeamVaultUnavailableError({
            reason: `Browser storage write failed: ${String(cause)}`,
          }),
        try: () => {
          storage.setItem(storageKey, serialized);
        },
      });
    }
  );

  const save = Effect.fn("TeamVault.browser.save")(function* save(
    input: SaveTeamInput
  ) {
    const current = yield* readPayload();
    const now = yield* DateTime.now;
    const createdAtIso = DateTime.formatIso(now);
    const id = yield* createTeamId(now);
    const record = buildSavedRecord(id, createdAtIso, input);

    yield* writePayload({
      teams: [...current.teams, record],
      version: 1,
    });

    return record;
  });

  const get = Effect.fn("TeamVault.browser.get")(function* get(id: string) {
    const current = yield* readPayload();
    const found = current.teams.find((item) => item.id === id);

    if (found === undefined) {
      return yield* new SavedTeamNotFoundError({ id });
    }

    return found;
  });

  const list = Effect.fn("TeamVault.browser.list")(function* list(
    game?: string
  ) {
    const current = yield* readPayload();

    return game === undefined
      ? current.teams
      : current.teams.filter((item) => item.game === game);
  });

  const remove = Effect.fn("TeamVault.browser.delete")(function* remove(
    id: string
  ) {
    const current = yield* readPayload();
    const exists = current.teams.some((item) => item.id === id);

    if (!exists) {
      return yield* new SavedTeamNotFoundError({ id });
    }

    return yield* writePayload({
      teams: current.teams.filter((item) => item.id !== id),
      version: 1,
    });
  });

  return { delete: remove, get, list, save } as const;
};

export const browserTeamVaultLayer = (
  storage: StorageLike,
  storageKey = TEAM_VAULT_STORAGE_KEY
) => Layer.succeed(TeamVault, makeBrowserTeamVault(storage, storageKey));
