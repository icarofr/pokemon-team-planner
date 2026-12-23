import { Effect, Layer } from "effect";

import { EventSink } from "./event-sink-port.js";

export const eventsOffLayer = Layer.succeed(EventSink, {
  record: Effect.fn("EventSink.off.record")(() => Effect.void),
});
