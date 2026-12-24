import { EventSink, MAX_TEAM_SIZE } from "@poketeam/core";
import type { PlannerEventValue } from "@poketeam/core";
import { Effect, Layer, Ref } from "effect";

export const redactEvent = (event: PlannerEventValue): PlannerEventValue => {
  const base: PlannerEventValue = {
    game: event.game.slice(0, 32),
    kind: event.kind,
    surface: event.surface.slice(0, 32),
    timestampMs: Math.floor(event.timestampMs / 1000) * 1000,
  };

  return event.memberCount === undefined
    ? base
    : {
        ...base,
        memberCount: Math.max(0, Math.min(MAX_TEAM_SIZE, event.memberCount)),
      };
};

export const makeMemoryEvents = Effect.fnUntraced(function* makeEvents(
  capacity = 256
) {
  const ref = yield* Ref.make<readonly PlannerEventValue[]>([]);

  const record = Effect.fn("Events.memory.record")(function* record(
    event: PlannerEventValue
  ) {
    const redacted = redactEvent(event);

    yield* Ref.update(ref, (items) => {
      const next = [...items, redacted];

      return next.length > capacity ? next.slice(next.length - capacity) : next;
    });
  });

  const recorded = Ref.get(ref);

  return {
    layer: Layer.succeed(EventSink, { record }),
    record,
    recorded,
  } as const;
});

export const memoryEventsLayer = Layer.effect(
  EventSink,
  Effect.map(makeMemoryEvents(), (memory) => ({ record: memory.record }))
);
