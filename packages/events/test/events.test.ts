import { describe, expect, it } from "@effect/vitest";
import { EventSink } from "@poketeam/core";
import { Effect, Schema } from "effect";

import { makeMemoryEvents, redactEvent } from "../src/memory.js";

describe("@poketeam/events cartridge", () => {
  it.prop(
    "redacts timestamps to second granularity and clamps member counts to 0..6",
    {
      memberCount: Schema.Int.check(
        Schema.isBetween({ maximum: 50, minimum: -10 })
      ),
      timestampMs: Schema.Int.check(
        Schema.isBetween({ maximum: 2_000_000_000_000, minimum: 0 })
      ),
    },
    ({ memberCount, timestampMs }) => {
      const redacted = redactEvent({
        game: "sv",
        kind: "team.analyzed",
        memberCount,
        surface: "rpc",
        timestampMs,
      });

      expect(redacted.timestampMs % 1000).toBe(0);
      expect(redacted.memberCount).toBeGreaterThanOrEqual(0);
      expect(redacted.memberCount).toBeLessThanOrEqual(6);
    }
  );

  it.effect("records redacted events up to bounded capacity", () =>
    Effect.gen(function* testBoundedCapture() {
      const memory = yield* makeMemoryEvents(2);
      const sink = yield* EventSink.pipe(Effect.provide(memory.layer));

      yield* sink.record({
        game: "rby",
        kind: "team.analyzed",
        memberCount: 3,
        surface: "cli",
        timestampMs: 1234,
      });
      yield* sink.record({
        game: "sv",
        kind: "team.saved",
        memberCount: 6,
        surface: "rpc",
        timestampMs: 2567,
      });
      yield* sink.record({
        game: "rse",
        kind: "team.deleted",
        memberCount: 1,
        surface: "http",
        timestampMs: 3999,
      });

      const recorded = yield* memory.recorded;

      expect(recorded.length).toBe(2);
      expect(recorded[0]?.game).toBe("sv");
      expect(recorded[1]?.game).toBe("rse");
    })
  );
});
