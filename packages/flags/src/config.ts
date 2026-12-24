import { PlannerConfig } from "@poketeam/core/config";
import { Effect, Layer } from "effect";

import { memoryFlagsLayer, parseFlagOverrides } from "./memory.js";

export const configFlagsLayer = Layer.unwrap(
  Effect.gen(function* buildConfigFlags() {
    const config = yield* PlannerConfig;

    return memoryFlagsLayer(parseFlagOverrides(config.flagsOverrides));
  })
);
