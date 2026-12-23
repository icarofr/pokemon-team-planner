import { DatabaseSync } from "node:sqlite";
import type { SQLOutputValue } from "node:sqlite";

import {
  SavedTeamNotFoundError,
  TeamMemberSpec,
  TeamVault,
  TeamVaultUnavailableError,
} from "@poketeam/core";
import type { SaveTeamInput, SavedTeamValue } from "@poketeam/core";
import {
  DateTime,
  Effect,
  FileSystem,
  Layer,
  Path,
  Random,
  Schema,
} from "effect";

export const TEAM_VAULT_SQLITE_SCHEMA = `
CREATE TABLE IF NOT EXISTS saved_teams (
  seq INTEGER PRIMARY KEY AUTOINCREMENT,
  id TEXT NOT NULL UNIQUE,
  game TEXT NOT NULL,
  title TEXT NOT NULL,
  notes TEXT,
  members_json TEXT NOT NULL,
  share_hash TEXT NOT NULL,
  created_at_iso TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_saved_teams_game ON saved_teams (game);
`;

const SqliteSavedTeamRow = Schema.Struct({
  created_at_iso: Schema.NonEmptyString,
  game: Schema.NonEmptyString,
  id: Schema.NonEmptyString,
  members_json: Schema.String,
  notes: Schema.NullOr(Schema.String),
  share_hash: Schema.NonEmptyString,
  title: Schema.NonEmptyString,
});

const MembersJson = Schema.fromJsonString(Schema.Array(TeamMemberSpec));

const decodeRow = Schema.decodeUnknownEffect(SqliteSavedTeamRow);

const decodeMembers = Schema.decodeUnknownEffect(MembersJson);

const encodeMembers = Schema.encodeEffect(MembersJson);

const vaultError = (action: string, cause: unknown) =>
  new TeamVaultUnavailableError({
    reason: `SQLite team vault ${action} failed: ${String(cause)}`,
  });

const rowToSavedTeam = Effect.fn("TeamVault.sqlite.decodeRow")(
  function* rowToSavedTeam(raw: Record<string, SQLOutputValue>) {
    const row = yield* decodeRow(raw).pipe(
      Effect.mapError((cause) => vaultError("row decode", cause))
    );

    const members = yield* decodeMembers(row.members_json).pipe(
      Effect.mapError((cause) => vaultError("members decode", cause))
    );

    const base: SavedTeamValue = {
      createdAtIso: row.created_at_iso,
      game: row.game,
      id: row.id,
      members,
      shareHash: row.share_hash,
      title: row.title,
    };

    return row.notes === null ? base : { ...base, notes: row.notes };
  }
);

const createTeamId = Effect.fn("TeamVault.sqlite.createId")(
  function* createTeamId(now: DateTime.Utc) {
    const suffix = yield* Random.nextIntBetween(100_000, 999_999);

    return `team_${String(DateTime.toEpochMillis(now))}_${String(suffix)}`;
  }
);

export const sqliteTeamVaultLayer = (dbPath: string) =>
  Layer.effect(
    TeamVault,
    Effect.gen(function* makeSqliteTeamVault() {
      if (dbPath !== ":memory:") {
        const fs = yield* FileSystem.FileSystem;
        const path = yield* Path.Path;
        const parent = path.dirname(dbPath);

        yield* fs
          .makeDirectory(parent, { recursive: true })
          .pipe(
            Effect.mapError((cause) => vaultError("directory setup", cause))
          );
      }

      const db = yield* Effect.acquireRelease(
        Effect.try({
          catch: (cause) => vaultError("open", cause),
          try: () => {
            const instance = new DatabaseSync(dbPath);

            if (dbPath !== ":memory:") {
              instance.exec("PRAGMA journal_mode = WAL;");
            }

            instance.exec(TEAM_VAULT_SQLITE_SCHEMA);

            return instance;
          },
        }),
        (instance) =>
          Effect.sync(() => {
            instance.close();
          })
      );

      const insertStmt = db.prepare(
        "INSERT INTO saved_teams (id, game, title, notes, members_json, share_hash, created_at_iso) VALUES (?, ?, ?, ?, ?, ?, ?)"
      );

      const selectByIdStmt = db.prepare(
        "SELECT id, game, title, notes, members_json, share_hash, created_at_iso FROM saved_teams WHERE id = ?"
      );

      const selectAllStmt = db.prepare(
        "SELECT id, game, title, notes, members_json, share_hash, created_at_iso FROM saved_teams ORDER BY seq ASC"
      );

      const selectByGameStmt = db.prepare(
        "SELECT id, game, title, notes, members_json, share_hash, created_at_iso FROM saved_teams WHERE game = ? ORDER BY seq ASC"
      );

      const deleteByIdStmt = db.prepare("DELETE FROM saved_teams WHERE id = ?");

      const save = Effect.fn("TeamVault.sqlite.save")(function* save(
        input: SaveTeamInput
      ) {
        const now = yield* DateTime.now;
        const createdAtIso = DateTime.formatIso(now);
        const id = yield* createTeamId(now);

        const membersJson = yield* encodeMembers(input.members).pipe(
          Effect.mapError((cause) => vaultError("members encode", cause))
        );

        yield* Effect.try({
          catch: (cause) => vaultError("insert", cause),
          try: () => {
            insertStmt.run(
              id,
              input.game,
              input.title,
              input.notes ?? null,
              membersJson,
              input.shareHash,
              createdAtIso
            );
          },
        });

        const base: SavedTeamValue = {
          createdAtIso,
          game: input.game,
          id,
          members: input.members,
          shareHash: input.shareHash,
          title: input.title,
        };

        return input.notes === undefined
          ? base
          : { ...base, notes: input.notes };
      });

      const get = Effect.fn("TeamVault.sqlite.get")(function* get(id: string) {
        const raw = yield* Effect.try({
          catch: (cause) => vaultError("get", cause),
          try: () => selectByIdStmt.get(id),
        });

        if (raw === undefined) {
          return yield* new SavedTeamNotFoundError({ id });
        }

        return yield* rowToSavedTeam(raw);
      });

      const list = Effect.fn("TeamVault.sqlite.list")(function* list(
        game?: string
      ) {
        const rows = yield* Effect.try({
          catch: (cause) => vaultError("list", cause),
          try: () =>
            game === undefined
              ? selectAllStmt.all()
              : selectByGameStmt.all(game),
        });

        const teams: SavedTeamValue[] = [];

        for (const row of rows) {
          teams.push(yield* rowToSavedTeam(row));
        }

        return teams;
      });

      const remove = Effect.fn("TeamVault.sqlite.delete")(function* remove(
        id: string
      ) {
        const result = yield* Effect.try({
          catch: (cause) => vaultError("delete", cause),
          try: () => deleteByIdStmt.run(id),
        });

        if (result.changes === 0) {
          return yield* new SavedTeamNotFoundError({ id });
        }

        return yield* Effect.void;
      });

      return { delete: remove, get, list, save } as const;
    })
  );
