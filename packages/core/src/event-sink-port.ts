import { Context, Schema } from "effect";
import type { Effect } from "effect";

export const PlannerEventKind = Schema.Literals([
  "team.analyzed",
  "team.randomized",
  "team.saved",
  "team.deleted",
  "dex.filtered",
]);

export type PlannerEventKindValue = typeof PlannerEventKind.Type;

export const PlannerEvent = Schema.Struct({
  game: Schema.String,
  kind: PlannerEventKind,
  memberCount: Schema.optionalKey(Schema.Int),
  surface: Schema.String,
  timestampMs: Schema.Finite,
});

export type PlannerEventValue = typeof PlannerEvent.Type;

export class EventSink extends Context.Service<
  EventSink,
  {
    readonly record: (event: PlannerEventValue) => Effect.Effect<void>;
  }
>()("@poketeam/core/event-sink-port/EventSink") {}
