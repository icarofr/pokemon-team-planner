import { NodeServices } from "@effect/platform-node";
import { describe, expect, it } from "@effect/vitest";
import { TeamVault } from "@poketeam/core";
import { Effect, FileSystem, Layer, Path } from "effect";

import {
  browserTeamVaultLayer,
  TEAM_VAULT_STORAGE_KEY,
} from "../src/browser.js";
import type { StorageLike } from "../src/browser.js";
import { memoryTeamVaultLayer } from "../src/memory.js";
import { sqliteTeamVaultLayer } from "../src/sqlite.js";

const createStubStorage = () => {
  const data = new Map<string, string>();

  const storage: StorageLike = {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
  };

  return { data, storage };
};

const verifyVaultContract = Effect.gen(function* verifyContract() {
  const vault = yield* TeamVault;

  const saved = yield* vault.save({
    game: "sv",
    members: [
      { slug: "meowscarada", teraType: "grass" },
      { shiny: true, slug: "tinkaton" },
    ],
    notes: "Test squad",
    shareHash: "#sv+meowscarada+tinkaton",
    title: "Paldea Squad",
  });

  const fetched = yield* vault.get(saved.id);
  const svList = yield* vault.list("sv");
  const rbyList = yield* vault.list("rby");
  const allList = yield* vault.list();

  expect(fetched.title).toBe("Paldea Squad");
  expect(fetched.notes).toBe("Test squad");
  expect(fetched.members).toEqual([
    { slug: "meowscarada", teraType: "grass" },
    { shiny: true, slug: "tinkaton" },
  ]);
  expect(svList.length).toBe(1);
  expect(rbyList.length).toBe(0);
  expect(allList.length).toBe(1);

  yield* vault.delete(saved.id);

  const missing = yield* Effect.flip(vault.get(saved.id));

  expect(missing._tag).toBe("SavedTeamNotFoundError");

  const missingDelete = yield* Effect.flip(vault.delete(saved.id));

  expect(missingDelete._tag).toBe("SavedTeamNotFoundError");
});

describe("@poketeam/team-vault cartridge conformance", () => {
  it.effect("memory adapter passes the TeamVault contract", () =>
    verifyVaultContract.pipe(Effect.provide(memoryTeamVaultLayer()))
  );

  it.effect("sqlite (:memory:) adapter passes the TeamVault contract", () =>
    verifyVaultContract.pipe(
      Effect.provide(
        sqliteTeamVaultLayer(":memory:").pipe(Layer.provide(NodeServices.layer))
      )
    )
  );

  it.effect("browser adapter passes the TeamVault contract", () => {
    const { storage } = createStubStorage();

    return verifyVaultContract.pipe(
      Effect.provide(browserTeamVaultLayer(storage))
    );
  });

  it.effect(
    "browser adapter recovers cleanly when localStorage holds corrupt JSON",
    () => {
      const { data, storage } = createStubStorage();

      data.set(TEAM_VAULT_STORAGE_KEY, "{not valid json");

      return Effect.gen(function* testRecovery() {
        const vault = yield* TeamVault;
        const initial = yield* vault.list();

        expect(initial).toEqual([]);

        const saved = yield* vault.save({
          game: "rse",
          members: [{ slug: "swampert" }],
          shareHash: "#rse+swampert",
          title: "Recovered Hoenn",
        });

        const after = yield* vault.list("rse");

        expect(after.length).toBe(1);
        expect(after[0]?.id).toBe(saved.id);
      }).pipe(Effect.provide(browserTeamVaultLayer(storage)));
    }
  );

  it.effect(
    "sqlite file adapter persists teams durably across database close and reopen",
    () =>
      Effect.gen(function* testSqlitePersistence() {
        const fs = yield* FileSystem.FileSystem;
        const path = yield* Path.Path;
        const tempDir = yield* fs.makeTempDirectoryScoped();
        const dbPath = path.join(tempDir, "vault.sqlite");

        const saved = yield* Effect.gen(function* writeOnce() {
          const vault = yield* TeamVault;

          return yield* vault.save({
            game: "bw2",
            members: [{ slug: "samurott" }, { slug: "lucario" }],
            notes: "Unova league",
            shareHash: "#bw2+samurott+lucario",
            title: "Unova Champions",
          });
        }).pipe(
          Effect.provide(
            sqliteTeamVaultLayer(dbPath).pipe(Layer.provide(NodeServices.layer))
          )
        );

        const reloaded = yield* Effect.gen(function* readAfterReopen() {
          const vault = yield* TeamVault;

          return yield* vault.get(saved.id);
        }).pipe(
          Effect.provide(
            sqliteTeamVaultLayer(dbPath).pipe(Layer.provide(NodeServices.layer))
          )
        );

        expect(reloaded.id).toBe(saved.id);
        expect(reloaded.title).toBe("Unova Champions");
        expect(reloaded.members.length).toBe(2);
      }).pipe(Effect.provide(NodeServices.layer))
  );
});
