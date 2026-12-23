import { Effect, Layer } from "effect";

import { FeatureFlags, FLAG_BY_NAME, PLANNER_FLAGS } from "./flags-port.js";
import { UnknownFlagError } from "./schema.js";

export const flagsOffLayer = Layer.succeed(FeatureFlags, {
  get: Effect.fn("FeatureFlags.off.get")(function* getFlagOff(name: string) {
    const declaration = FLAG_BY_NAME.get(name);

    if (declaration === undefined) {
      return yield* Effect.fail(new UnknownFlagError({ flag: name }));
    }

    return declaration.defaultValue;
  }),
  list: Effect.fn("FeatureFlags.off.list")(() => Effect.succeed(PLANNER_FLAGS)),
});
