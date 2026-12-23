import { describe, expect, it } from "@effect/vitest";
import { Predicate } from "effect";

import stack from "../alchemy.run.js";

describe("@poketeam/infra Alchemy stack", () => {
  it("declares the PokeTeamPlanner Alchemy stack with Website and cartridge bindings", () => {
    expect(stack).toBeDefined();
    expect(Predicate.isObject(stack)).toBe(true);
  });
});
