// @effect-diagnostics-next-line nodeBuiltinImport:off -- NodeHttpServer.layer requires a node:http server factory.
import { createServer } from "node:http";

import {
  NodeHttpServer,
  NodeRuntime,
  NodeServices,
} from "@effect/platform-node";
import { PlannerConfig } from "@poketeam/core/config";
import { Effect, Layer, Path } from "effect";
import { HttpServer } from "effect/http";

import { createNodeWebApp } from "./node-app.js";

const serverLayer = Layer.unwrap(
  Effect.gen(function* buildProductionServer() {
    const path = yield* Path.Path;
    const config = yield* PlannerConfig;

    const clientRoot = path.resolve(
      new URL("../client", import.meta.url).pathname
    );

    return HttpServer.serve(
      createNodeWebApp(clientRoot, config.publicOrigin)
    ).pipe(
      HttpServer.withLogAddress,
      Layer.provide(
        NodeHttpServer.layer(() => createServer(), {
          host: config.host,
          port: config.port,
        })
      )
    );
  })
).pipe(
  Layer.provide(Layer.mergeAll(PlannerConfig.layer, NodeServices.layer)),
  Layer.orDie
);

NodeRuntime.runMain(Layer.launch(serverLayer));
