import { describe, expect, it } from "@effect/vitest";
import { Effect, Layer } from "effect";

import { eventsOffLayer } from "../src/events-off.js";
import { flagsOffLayer } from "../src/flags-off.js";
import {
  analyzeTeam,
  getFlag,
  listGames,
  randomizeTeam,
  saveTeam,
} from "../src/index.js";
import { teamVaultOffLayer } from "../src/team-vault-off.js";

const allCartridgesDetachedLayer = Layer.mergeAll(
  teamVaultOffLayer,
  eventsOffLayer,
  flagsOffLayer
);

describe("Cartridge removal proof (all *-off seams)", () => {
  it.effect(
    "core planning, analysis, randomizing, and flag defaults keep working with every cartridge detached",
    () =>
      Effect.gen(function* testDetached() {
        const games = yield* listGames.handler({});

        const analysis = yield* analyzeTeam.handler({
          game: "sv",
          members: [{ slug: "sprigatito" }, { slug: "fuecoco" }],
        });

        const random = yield* randomizeTeam.handler({
          count: 4,
          game: "rse",
          seed: 42,
        });

        const flag = yield* getFlag.handler({ name: "dragAndDropReorder" });

        expect(games.total).toBe(22);
        expect(analysis.memberCount).toBe(2);
        expect(random.members.length).toBe(4);
        expect(flag.enabled).toBe(true);

        const saveError = yield* Effect.flip(
          saveTeam.handler({
            game: "sv",
            members: [{ slug: "sprigatito" }],
            title: "Offline Save",
          })
        );

        expect(saveError._tag).toBe("TeamVaultUnavailableError");
      }).pipe(Effect.provide(allCartridgesDetachedLayer))
  );
});
