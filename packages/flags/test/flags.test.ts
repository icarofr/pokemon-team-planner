import { describe, expect, it } from "@effect/vitest";
import { FeatureFlags, PLANNER_FLAGS } from "@poketeam/core";
import { PlannerConfig } from "@poketeam/core/config";
import { DateTime, Effect, Layer } from "effect";

import { configFlagsLayer } from "../src/config.js";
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

  it.effect(
    "configFlagsLayer evaluates overrides from PlannerConfig.flagsOverrides",
    () =>
      Effect.gen(function* testConfigFlags() {
        const flags = yield* FeatureFlags;

        expect(yield* flags.get("smartRandomizer")).toBe(false);
        expect((yield* flags.list()).length).toBe(PLANNER_FLAGS.length);
      }).pipe(
        Effect.provide(
          configFlagsLayer.pipe(
            Layer.provide(
              Layer.succeed(PlannerConfig, {
                appEnv: "test",
                eventsEnabled: false,
                flagsOverrides: "smartRandomizer=false",
                host: "127.0.0.1",
                port: 3000,
                publicOrigin: "https://pokeplanner.icaro.fr",
                teamVaultDbPath: "",
              })
            )
          )
        )
      )
  );

  it.live("every declared flag has a non-expired ISO removeAfter date", () =>
    Effect.gen(function* testFlagExpiry() {
      const todayIso = DateTime.formatIsoDateUtc(yield* DateTime.now);

      for (const flag of PLANNER_FLAGS) {
        expect(flag.removeAfter).toMatch(/^\d{4}-\d{2}-\d{2}$/u);
        expect(flag.removeAfter >= todayIso).toBe(true);
      }
    })
  );
});
