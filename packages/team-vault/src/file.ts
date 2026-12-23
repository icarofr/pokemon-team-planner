import {
  SavedTeam,
  SavedTeamNotFoundError,
  TeamVault,
  TeamVaultUnavailableError,
} from "@poketeam/core";
import type { SaveTeamInput, SavedTeamValue } from "@poketeam/core";
import { DateTime, Effect, FileSystem, Layer, Path, Schema } from "effect";

const VaultFile = Schema.Struct({
  nextId: Schema.Int,
  teams: Schema.Array(SavedTeam),
});

const decodeVault = Schema.decodeUnknownEffect(
  Schema.fromJsonString(VaultFile)
);

const encodeVault = Schema.encodeEffect(Schema.fromJsonString(VaultFile));

const emptyVaultState: typeof VaultFile.Type = { nextId: 1, teams: [] };

const buildRecord = (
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

export const fileTeamVaultLayer = (directory: string) =>
  Layer.effect(
    TeamVault,
    Effect.gen(function* makeFileTeamVault() {
      const fs = yield* FileSystem.FileSystem;
      const path = yield* Path.Path;
      const filePath = path.join(directory, "teams.json");

      const readState = Effect.fn("TeamVault.file.readState")(
        function* readState() {
          const exists = yield* fs.exists(filePath).pipe(
            Effect.mapError(
              (cause) =>
                new TeamVaultUnavailableError({
                  reason: `Failed to inspect vault file: ${String(cause)}`,
                })
            )
          );

          if (!exists) {
            return emptyVaultState;
          }

          const raw = yield* fs.readFileString(filePath).pipe(
            Effect.mapError(
              (cause) =>
                new TeamVaultUnavailableError({
                  reason: `Failed to read vault file: ${String(cause)}`,
                })
            )
          );

          return yield* decodeVault(raw).pipe(
            Effect.mapError(
              (cause) =>
                new TeamVaultUnavailableError({
                  reason: `Corrupt team vault payload: ${String(cause)}`,
                })
            )
          );
        }
      );

      const writeState = Effect.fn("TeamVault.file.writeState")(
        function* writeState(state: typeof VaultFile.Type) {
          yield* fs.makeDirectory(directory, { recursive: true }).pipe(
            Effect.mapError(
              (cause) =>
                new TeamVaultUnavailableError({
                  reason: `Failed to create vault directory: ${String(cause)}`,
                })
            )
          );

          const encoded = yield* encodeVault(state).pipe(
            Effect.mapError(
              (cause) =>
                new TeamVaultUnavailableError({
                  reason: `Failed to encode vault state: ${String(cause)}`,
                })
            )
          );

          yield* fs.writeFileString(filePath, encoded).pipe(
            Effect.mapError(
              (cause) =>
                new TeamVaultUnavailableError({
                  reason: `Failed to write vault file: ${String(cause)}`,
                })
            )
          );
        }
      );

      const save = Effect.fn("TeamVault.file.save")(function* save(
        input: SaveTeamInput
      ) {
        const state = yield* readState();
        const now = yield* DateTime.now;
        const createdAtIso = DateTime.formatIso(now);
        const id = `team_${String(state.nextId)}`;
        const record = buildRecord(id, createdAtIso, input);

        yield* writeState({
          nextId: state.nextId + 1,
          teams: [...state.teams, record],
        });

        return record;
      });

      const get = Effect.fn("TeamVault.file.get")(function* get(id: string) {
        const state = yield* readState();
        const found = state.teams.find((item) => item.id === id);

        if (found === undefined) {
          return yield* Effect.fail(new SavedTeamNotFoundError({ id }));
        }

        return found;
      });

      const list = Effect.fn("TeamVault.file.list")(function* list(
        game?: string
      ) {
        const state = yield* readState();

        return game === undefined
          ? state.teams
          : state.teams.filter((item) => item.game === game);
      });

      const remove = Effect.fn("TeamVault.file.delete")(function* remove(
        id: string
      ) {
        const state = yield* readState();
        const exists = state.teams.some((item) => item.id === id);

        if (!exists) {
          return yield* Effect.fail(new SavedTeamNotFoundError({ id }));
        }

        return yield* writeState({
          nextId: state.nextId,
          teams: state.teams.filter((item) => item.id !== id),
        });
      });

      return { delete: remove, get, list, save } as const;
    })
  );
