import { PlannerConfig } from "@poketeam/core/config";
import { eventsOffLayer } from "@poketeam/core/events-off";
import { memoryEventsLayer } from "@poketeam/events/memory";
import { Effect, Layer } from "effect";

export const webEventsLayer = Layer.unwrap(
  Effect.gen(function* buildWebEvents() {
    const config = yield* PlannerConfig;

    return config.eventsEnabled ? memoryEventsLayer : eventsOffLayer;
  })
);
