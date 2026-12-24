import { describe, expect, it } from "@effect/vitest";
import { Effect, Layer } from "effect";

import { eventsOffLayer } from "../src/events-off.js";
import { flagsOffLayer } from "../src/flags-off.js";
import {
  analyzeTeam,
  encodeTeamUrl,
  getFlag,
  listGames,
  publicWebCapabilities,
  randomizeTeam,
  saveTeam,
  validateTeamForGame,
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

        const flag = yield* getFlag.handler({ name: "smartRandomizer" });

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

  it("publicWebCapabilities omits unauthenticated shared server vault capabilities", () => {
    const names = publicWebCapabilities.map((cap) => cap.contract.name);

    expect(names).toContain("listGames");
    expect(names).toContain("analyzeTeam");
    expect(names).toContain("randomizeTeam");
    expect(names).not.toContain("saveTeam");
    expect(names).not.toContain("getSavedTeam");
    expect(names).not.toContain("listSavedTeams");
    expect(names).not.toContain("deleteSavedTeam");
  });

  it.effect(
    "validateTeamForGame enforces game legality, max-6 roster, and unique species across capabilities",
    () =>
      Effect.gen(function* testValidation() {
        const valid = yield* validateTeamForGame("sv", [
          { slug: "sprigatito" },
          { slug: "fuecoco" },
        ]);

        expect(valid.slug).toBe("sv");

        const unknownGame = yield* Effect.flip(
          validateTeamForGame("not_a_real_game", [{ slug: "sprigatito" }])
        );

        expect(unknownGame._tag).toBe("UnknownGameError");

        const oversized = yield* Effect.flip(
          validateTeamForGame("sv", [
            { slug: "sprigatito" },
            { slug: "fuecoco" },
            { slug: "quaxly" },
            { slug: "tinkaton" },
            { slug: "clodsire" },
            { slug: "baxcalibur" },
            { slug: "pikachu" },
          ])
        );

        expect(oversized._tag).toBe("InvalidTeamError");

        const duplicateMembers = [
          { slug: "sprigatito" },
          { slug: "sprigatito" },
        ];

        const duplicateDirect = yield* Effect.flip(
          validateTeamForGame("sv", duplicateMembers)
        );

        expect(duplicateDirect._tag).toBe("InvalidTeamError");

        const duplicateAnalysis = yield* Effect.flip(
          analyzeTeam.handler({ game: "sv", members: duplicateMembers })
        );

        expect(duplicateAnalysis._tag).toBe("InvalidTeamError");

        const duplicateEncode = yield* Effect.flip(
          encodeTeamUrl.handler({ game: "sv", members: duplicateMembers })
        );

        expect(duplicateEncode._tag).toBe("InvalidTeamError");

        const illegalMon = yield* Effect.flip(
          validateTeamForGame("rby", [{ slug: "sprigatito" }])
        );

        expect(illegalMon._tag).toBe("UnknownPokemonError");
      }).pipe(Effect.provide(allCartridgesDetachedLayer))
  );
});
