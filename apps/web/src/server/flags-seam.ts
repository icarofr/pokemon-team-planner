import { PlannerConfig } from "@poketeam/core/config";
import { memoryFlagsLayer, parseFlagOverrides } from "@poketeam/flags/memory";
import { Effect, Layer } from "effect";

export const webFlagsLayer = Layer.unwrap(
  Effect.gen(function* buildWebFlags() {
    const config = yield* PlannerConfig;

    return memoryFlagsLayer(parseFlagOverrides(config.flagsOverrides));
  })
);
