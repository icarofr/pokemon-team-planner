import { NodeRuntime, NodeServices } from "@effect/platform-node";
import { Effect, Layer } from "effect";

import { runCommand } from "./command.js";
import { cartridgeServicesLayer } from "./seams.js";

const runtimeLayer = cartridgeServicesLayer.pipe(
  Layer.provideMerge(NodeServices.layer)
);

const main = runCommand.pipe(Effect.provide(runtimeLayer));

NodeRuntime.runMain(main);
