import { describe, expect, it } from "@effect/vitest";
import { Option, Schema } from "effect";

import {
  analyzeTeamForGame,
  computeTypeProfile,
  decodeTeamHash,
  encodeTeamHash,
  getDexSectionsForGame,
  getGameSummary,
  getTypeChartForGeneration,
  listAllGames,
  pickRandomTeam,
  PokemonTypeName,
} from "../src/domain.js";

describe("Pokémon domain properties", () => {
  it("loads all 22 mainline and spin-off games with generation-accurate type charts", () => {
    const games = listAllGames();

    expect(games.length).toBe(22);
    expect(getTypeChartForGeneration(1).orderedTypes.length).toBe(15);
    expect(getTypeChartForGeneration(3).orderedTypes.length).toBe(17);
    expect(getTypeChartForGeneration(9).orderedTypes.length).toBe(18);
  });

  it.prop(
    "immunities never appear in weaknesses for any dual-type combination",
    {
      t1: PokemonTypeName,
      t2: PokemonTypeName,
    },
    ({ t1, t2 }) => {
      const chart = getTypeChartForGeneration(9);
      const profile = computeTypeProfile(chart, t1 === t2 ? [t1] : [t1, t2]);

      for (const immune of profile.immunities) {
        expect(profile.weaknesses.has(immune)).toBe(false);
      }
    }
  );

  it.prop(
    "Terastallize overrides defensive weaknesses to match the single Tera type",
    {
      base1: PokemonTypeName,
      base2: PokemonTypeName,
      tera: PokemonTypeName,
    },
    ({ base1, base2, tera }) => {
      const chart = getTypeChartForGeneration(9);
      const terastallized = computeTypeProfile(chart, [base1, base2], tera);
      const pureTera = computeTypeProfile(chart, [tera]);

      expect([...terastallized.weaknesses].toSorted()).toEqual(
        [...pureTera.weaknesses].toSorted()
      );
      expect([...terastallized.immunities].toSorted()).toEqual(
        [...pureTera.immunities].toSorted()
      );

      for (const target of pureTera.coverage) {
        expect(terastallized.coverage.has(target)).toBe(true);
      }
    }
  );

  it.prop(
    "randomizer produces unique legal party members that round-trip through the share hash",
    {
      seed: Schema.Int.check(
        Schema.isBetween({ maximum: 100_000, minimum: 1 })
      ),
    },
    ({ seed }) => {
      const members = pickRandomTeam({
        count: 6,
        gameSlug: "sv",
        preferTypeDiversity: true,
        seed,
      });

      expect(members.length).toBe(6);

      const uniqueSlugs = new Set(members.map((m) => m.slug));

      expect(uniqueSlugs.size).toBe(6);

      const hash = encodeTeamHash("sv", members);
      const decoded = decodeTeamHash(hash);

      expect(Option.isSome(decoded)).toBe(true);

      if (Option.isSome(decoded)) {
        expect(decoded.value.game).toBe("sv");
        expect(decoded.value.members.map((m) => m.slug)).toEqual(
          members.map((m) => m.slug)
        );
      }
    }
  );

  it("decodes classic OG hashes with numeric IDs and rich modifier hashes", () => {
    const ogDecoded = decodeTeamHash("#rby+1+4+7");

    expect(Option.isSome(ogDecoded)).toBe(true);

    if (Option.isSome(ogDecoded)) {
      expect(ogDecoded.value.game).toBe("rby");
      expect(ogDecoded.value.members.map((m) => m.slug)).toEqual([
        "bulbasaur",
        "charmander",
        "squirtle",
      ]);
    }

    const richHash = encodeTeamHash("sv", [
      { shiny: true, slug: "sprigatito", teraType: "fire" },
    ]);

    const richDecoded = decodeTeamHash(richHash);

    expect(Option.isSome(richDecoded)).toBe(true);

    if (Option.isSome(richDecoded)) {
      expect(richDecoded.value.members[0]).toEqual({
        shiny: true,
        slug: "sprigatito",
        teraType: "fire",
      });
    }

    expect(getDexSectionsForGame("sv")).toBeDefined();
    const gscWooper = decodeTeamHash("#gsc+194");

    expect(Option.isSome(gscWooper)).toBe(true);

    if (Option.isSome(gscWooper)) {
      expect(gscWooper.value.members.map((m) => m.slug)).toEqual(["wooper"]);
    }
  });

  it("computes HM coverage for Hoenn teams and respects Gen 1 Psychic/Fairy differences", () => {
    const hoenn = analyzeTeamForGame("rse", [{ slug: "swampert" }]);

    expect(hoenn).toBeDefined();
    expect(
      hoenn?.hmCoverage.some(
        (h) => h.move === "surf" && h.coveredBy.includes("swampert")
      )
    ).toBe(true);

    const kanto = getGameSummary("rby");
    const kantoSections = getDexSectionsForGame("rby");

    const clefairy = kantoSections?.[0]?.entries.find(
      (e) => e.slug === "clefairy"
    );

    expect(kanto?.gen).toBe(1);
    expect(clefairy?.types).toEqual(["normal"]);
  });
});
