import { describe, expect, it } from "@effect/vitest";
import { Effect } from "effect";

import { makeMemoryFlags, parseFlagOverrides } from "../src/memory.js";

describe("@poketeam/flags cartridge", () => {
  it("parseFlagOverrides parses JSON objects, key=value pairs, and blank strings", () => {
    expect(parseFlagOverrides("")).toEqual(new Map());

    expect(parseFlagOverrides('{"smartRandomizer":false}')).toEqual(
      new Map([["smartRandomizer", false]])
    );

    expect(parseFlagOverrides("smartRandomizer=false, ignored=maybe")).toEqual(
      new Map([["smartRandomizer", false]])
    );
  });

  it.effect(
    "evaluates defaults, applies overrides, and rejects unknown flags",
    () =>
      Effect.gen(function* testFlags() {
        const flags = yield* makeMemoryFlags();

        expect(yield* flags.get("smartRandomizer")).toBe(true);
        yield* flags.set("smartRandomizer", false);
        expect(yield* flags.get("smartRandomizer")).toBe(false);

        const unknown = yield* Effect.flip(flags.get("nonexistentFlag"));

        expect(unknown._tag).toBe("UnknownFlagError");
      })
  );
});
