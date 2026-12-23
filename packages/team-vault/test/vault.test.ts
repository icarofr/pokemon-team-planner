import { describe, expect, it } from "@effect/vitest";
import { TeamVault } from "@poketeam/core";
import { Effect } from "effect";

import { memoryTeamVaultLayer } from "../src/memory.js";

describe("@poketeam/team-vault cartridge", () => {
  it.effect("saves, gets, lists by game, and deletes a saved team", () =>
    Effect.gen(function* testVaultLifecycle() {
      const vault = yield* TeamVault;

      const saved = yield* vault.save({
        game: "sv",
        members: [{ slug: "meowscarada" }, { slug: "tinkaton" }],
        notes: "Test squad",
        shareHash: "#sv+meowscarada+tinkaton",
        title: "Paldea Squad",
      });

      const fetched = yield* vault.get(saved.id);
      const svList = yield* vault.list("sv");
      const rbyList = yield* vault.list("rby");

      expect(fetched.title).toBe("Paldea Squad");
      expect(svList.length).toBe(1);
      expect(rbyList.length).toBe(0);

      yield* vault.delete(saved.id);

      const missing = yield* Effect.flip(vault.get(saved.id));

      expect(missing._tag).toBe("SavedTeamNotFoundError");
    }).pipe(Effect.provide(memoryTeamVaultLayer()))
  );
});
