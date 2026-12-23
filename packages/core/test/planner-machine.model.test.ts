import { describe, expect, it } from "@effect/vitest";
import { EffectFailure } from "@xstate/effect";
import { Cause, Effect, Layer, Ref } from "effect";
import { getSimplePaths } from "xstate/graph";

import {
  analyzeTeamForGame,
  analyzeTeamMachine,
  EventSink,
  InvalidTeamError,
  runAnalyzeTeamMachine,
} from "../src/index.js";
import type { PlannerEventValue } from "../src/index.js";

describe("analyzeTeamMachine lifecycle", () => {
  it("explores finite machine graph states with xstate/graph", () => {
    const sampleAnalysis = analyzeTeamForGame("sv", [{ slug: "sprigatito" }]);
    const validateInvoke = analyzeTeamMachine.states.validating?.invoke[0];
    const recordInvoke = analyzeTeamMachine.states.recording?.invoke[0];

    expect(sampleAnalysis).toBeDefined();
    expect(validateInvoke).toBeDefined();
    expect(recordInvoke).toBeDefined();

    if (
      sampleAnalysis === undefined ||
      validateInvoke === undefined ||
      recordInvoke === undefined
    ) {
      return;
    }

    const paths = getSimplePaths(analyzeTeamMachine, {
      events: () => [
        {
          actorId: validateInvoke.id,
          output: sampleAnalysis,
          type: "xstate.done.actor",
        },
        {
          actorId: validateInvoke.id,
          error: new EffectFailure(
            Cause.fail(new InvalidTeamError({ reason: "synthetic failure" }))
          ),
          type: "xstate.error.actor",
        },
        {
          actorId: recordInvoke.id,
          output: true,
          type: "xstate.done.actor",
        },
      ],
      input: {
        game: "sv",
        members: [{ slug: "sprigatito" }],
        surface: "test",
      },
      limit: 20,
    });

    const visitedStates = new Set(paths.map((path) => path.state.value));

    expect(visitedStates.has("validating")).toBe(true);
    expect(visitedStates.has("recording")).toBe(true);
    expect(visitedStates.has("analyzed")).toBe(true);
    expect(visitedStates.has("rejected")).toBe(true);
  });

  it.effect(
    "transitions validating -> recording -> analyzed and emits one event",
    () =>
      Effect.gen(function* testHappyPath() {
        const eventsRef = yield* Ref.make<readonly PlannerEventValue[]>([]);

        const sinkLayer = Layer.succeed(EventSink, {
          record: Effect.fn("EventSink.test.record")(
            (event: PlannerEventValue) =>
              Ref.update(eventsRef, (items) => [...items, event])
          ),
        });

        const analysis = yield* runAnalyzeTeamMachine({
          game: "sv",
          members: [{ slug: "meowscarada" }, { slug: "skeledirge" }],
          surface: "test",
        }).pipe(Effect.provide(sinkLayer));

        const recorded = yield* Ref.get(eventsRef);

        expect(analysis.memberCount).toBe(2);
        expect(analysis.tallies.length).toBe(18);
        expect(recorded.length).toBe(1);
        expect(recorded[0]?.kind).toBe("team.analyzed");
      })
  );

  it.effect(
    "routes invalid game or duplicate Pokémon to rejected without recording events",
    () =>
      Effect.gen(function* testRejected() {
        const eventsRef = yield* Ref.make<readonly PlannerEventValue[]>([]);

        const sinkLayer = Layer.succeed(EventSink, {
          record: Effect.fn("EventSink.test.record")(
            (event: PlannerEventValue) =>
              Ref.update(eventsRef, (items) => [...items, event])
          ),
        });

        const unknownGameExit = yield* Effect.exit(
          runAnalyzeTeamMachine({
            game: "not-a-game",
            members: [],
            surface: "test",
          }).pipe(Effect.provide(sinkLayer))
        );

        const duplicateExit = yield* Effect.exit(
          runAnalyzeTeamMachine({
            game: "sv",
            members: [{ slug: "sprigatito" }, { slug: "sprigatito" }],
            surface: "test",
          }).pipe(Effect.provide(sinkLayer))
        );

        const recorded = yield* Ref.get(eventsRef);

        expect(unknownGameExit._tag).toBe("Failure");
        expect(duplicateExit._tag).toBe("Failure");
        expect(recorded.length).toBe(0);
      })
  );
});
