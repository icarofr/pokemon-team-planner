import { describe, expect, it } from "@effect/vitest";
import { Effect } from "effect";

import { makeMemoryFlags } from "../src/memory.js";

describe("@poketeam/flags cartridge", () => {
  it.effect(
    "evaluates defaults, applies overrides, and rejects unknown flags",
    () =>
      Effect.gen(function* testFlags() {
        const flags = yield* makeMemoryFlags();

        expect(yield* flags.get("dragAndDropReorder")).toBe(true);
        yield* flags.set("dragAndDropReorder", false);
        expect(yield* flags.get("dragAndDropReorder")).toBe(false);

        const unknown = yield* Effect.flip(flags.get("nonexistentFlag"));

        expect(unknown._tag).toBe("UnknownFlagError");
      })
  );
});
