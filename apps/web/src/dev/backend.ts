import { toToolkit } from "@poketeam/capability";
import { publicWebCapabilities } from "@poketeam/core";
import { devtools, devtoolsLayer } from "@poketeam/devtools";
import { Effect, Layer } from "effect";
import { McpProtocol, McpServer } from "effect/ai";
import { HttpRouter } from "effect/http";

import { createPlannerRoutes } from "../server/backend.js";
import { withSecurityHeaders } from "../server/routes.js";
import { serverCartridgesLayer } from "../server/seams.js";

const devRoutes = Layer.unwrap(
  Effect.map(
    devtools(publicWebCapabilities),
    ({ capabilities: all, recorded }) => {
      const toolkit = toToolkit(all);

      return Layer.mergeAll(
        createPlannerRoutes(recorded),
        McpServer.toolkit(toolkit.toolkit).pipe(
          Layer.provideMerge(toolkit.layer),
          Layer.provide(
            McpServer.layerHttp({
              name: "poketeam-devtools",
              path: "/__rat/mcp",
              protocols: [McpProtocol.v2025_06_18, McpProtocol.v2025_03_26],
              version: "0.1.0",
            })
          )
        )
      );
    }
  )
).pipe(Layer.provide(devtoolsLayer()), Layer.provide(serverCartridgesLayer));

const devWebHandler = HttpRouter.toWebHandler(devRoutes, {
  disableLogger: true,
});

export const backend = (request: Request): Promise<Response> =>
  Effect.runPromise(
    Effect.promise(() => devWebHandler.handler(request)).pipe(
      Effect.map(withSecurityHeaders)
    )
  );
