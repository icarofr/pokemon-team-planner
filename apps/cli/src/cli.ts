import { NodeRuntime, NodeServices } from "@effect/platform-node";
import { Effect, Layer } from "effect";

import { runCommand } from "./command.js";
import { cartridgeServicesLayer } from "./seams.js";

const main = runCommand.pipe(
  Effect.provide(Layer.mergeAll(cartridgeServicesLayer, NodeServices.layer))
);

NodeRuntime.runMain(main);
