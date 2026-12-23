import { toHttpApi, toRpc, toToolkit } from "@poketeam/capability";
import { capabilities } from "@poketeam/core";
import { devtools, devtoolsLayer } from "@poketeam/devtools";
import * as AlchemyHttp from "alchemy/Http";
import { Effect, Layer } from "effect";
import { McpProtocol, McpServer } from "effect/ai";
import { HttpRouter } from "effect/http";
import { HttpApiBuilder } from "effect/http-api";
import * as RpcSerialization from "effect/rpc/RpcSerialization";
import * as RpcServer from "effect/rpc/RpcServer";

import { serverCartridgesLayer } from "../server/seams.js";

const devRoutes = Layer.unwrap(
  Effect.map(devtools(capabilities), ({ capabilities: all, recorded }) => {
    const http = toHttpApi("PokeTeamPlanner", recorded);
    const rpc = toRpc(recorded);
    const toolkit = toToolkit(all);

    return Layer.mergeAll(
      HttpApiBuilder.layer(http.api, { openapiPath: "/openapi.json" }).pipe(
        Layer.provide(http.layer),
        Layer.provide(AlchemyHttp.Platform)
      ),
      RpcServer.layerHttp({
        group: rpc.group,
        path: "/rpc",
        protocol: "http",
      }).pipe(
        Layer.provide(rpc.layer),
        Layer.provide(RpcSerialization.layerJson)
      ),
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
  })
).pipe(Layer.provide(devtoolsLayer()), Layer.provide(serverCartridgesLayer));

const devWebHandler = HttpRouter.toWebHandler(devRoutes, {
  disableLogger: true,
});

export const backend = (request: Request): Promise<Response> => {
  const url = new URL(request.url);

  const rewritten = url.pathname.startsWith("/api/")
    ? new Request(
        new URL(url.pathname.slice(4) + url.search, url.origin),
        request
      )
    : request;

  return devWebHandler.handler(rewritten);
};
