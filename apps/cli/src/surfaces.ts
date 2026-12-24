// @effect-diagnostics-next-line nodeBuiltinImport:off -- NodeHttpServer.layer requires a node:http server factory.
import { createServer } from "node:http";

import { NodeHttpServer } from "@effect/platform-node";
import type { AnyCapability, SandboxLimits } from "@poketeam/capability";
import {
  layerSubprocess,
  toCodeMode,
  toHttpApi,
  toRpc,
  toToolkit,
} from "@poketeam/capability";
import { capabilities as coreCapabilities } from "@poketeam/core";
import { devtools, devtoolsLayer } from "@poketeam/devtools";
import { Effect, Layer, Logger } from "effect";
import { McpProtocol, McpServer } from "effect/ai";
import { HttpRouter } from "effect/http";
import { HttpApiBuilder, HttpApiScalar } from "effect/http-api";
import * as RpcSerialization from "effect/rpc/RpcSerialization";
import * as RpcServer from "effect/rpc/RpcServer";

import { VERSION } from "./version.js";

export const capabilities = coreCapabilities;

export const http = toHttpApi("PokeTeamPlanner", capabilities);

export const rpc = toRpc(capabilities);

export const tools = toToolkit(capabilities);

export const codeMode = toCodeMode(capabilities);

export const codeModeLimits = {
  maxOutputBytes: 1_048_576,
  maxToolCalls: 64,
} as const satisfies SandboxLimits;

export const routes = Layer.mergeAll(
  HttpApiBuilder.layer(http.api, { openapiPath: "/openapi.json" }).pipe(
    Layer.provide(http.layer)
  ),
  HttpApiScalar.layer(http.api, { path: "/docs" }),
  RpcServer.layerHttp({ group: rpc.group, path: "/rpc" }).pipe(
    Layer.provide(rpc.layer),
    Layer.provide(RpcSerialization.layerJson)
  )
);

export const SERVE_HOST = "127.0.0.1";

export const serverLayer = (port: number) =>
  NodeHttpServer.layer(() => createServer(), { host: SERVE_HOST, port });

export const webServer = (port: number) =>
  HttpRouter.serve(routes).pipe(Layer.provide(serverLayer(port)));

const mcpProtocols = [
  McpProtocol.v2025_06_18,
  McpProtocol.v2025_03_26,
  McpProtocol.v2024_11_05,
] as const;

const stdio = McpServer.layerStdio({
  name: "pokemon-team-planner",
  protocols: mcpProtocols,
  version: VERSION,
});

const withStdio = <A, E, R>(server: Layer.Layer<A, E, R>) =>
  server.pipe(
    Layer.provide(stdio),
    Layer.provide(Layer.succeed(Logger.LogToStderr, true))
  );

export const DEVTOOLS_MCP_PATH = "/__rat/mcp";

const withDevtools = <const Caps extends readonly AnyCapability[], A, E, R>(
  caps: Caps,
  build: (
    projected: Effect.Success<ReturnType<typeof devtools<Caps>>>
  ) => Layer.Layer<A, E, R>
) => Layer.unwrap(Effect.map(devtools(caps), build));

const toolkitServer = <const Caps extends readonly AnyCapability[]>(
  all: Caps
) => {
  const projected = toToolkit(all);

  return McpServer.toolkit(projected.toolkit).pipe(
    Layer.provideMerge(projected.layer)
  );
};

export const devtoolsRoutes = withDevtools(
  capabilities,
  ({ capabilities: all, recorded }) => {
    const api = toHttpApi("PokeTeamPlanner", recorded);
    const recordedRpc = toRpc(recorded);

    return Layer.mergeAll(
      HttpApiBuilder.layer(api.api, { openapiPath: "/openapi.json" }).pipe(
        Layer.provide(api.layer)
      ),
      HttpApiScalar.layer(api.api, { path: "/docs" }),
      RpcServer.layerHttp({ group: recordedRpc.group, path: "/rpc" }).pipe(
        Layer.provide(recordedRpc.layer),
        Layer.provide(RpcSerialization.layerJson)
      ),
      toolkitServer(all).pipe(
        Layer.provide(
          McpServer.layerHttp({
            name: "poketeam-devtools",
            path: DEVTOOLS_MCP_PATH,
            protocols: mcpProtocols,
            version: VERSION,
          })
        )
      )
    );
  }
);

export const devtoolsWebServer = (port: number) =>
  HttpRouter.serve(devtoolsRoutes).pipe(
    Layer.provide(devtoolsLayer()),
    Layer.provide(serverLayer(port))
  );

export const mcpServer = {
  codeMode: withStdio(
    McpServer.toolkit(codeMode.toolkit).pipe(
      Layer.provideMerge(codeMode.layer),
      Layer.provide(layerSubprocess(codeModeLimits))
    )
  ),
  devtools: withStdio(
    withDevtools(capabilities, ({ capabilities: all }) => toolkitServer(all))
  ).pipe(Layer.provide(devtoolsLayer())),
  devtoolsCodeMode: withStdio(
    withDevtools(capabilities, ({ capabilities: all }) => {
      const projected = toCodeMode(all);

      return McpServer.toolkit(projected.toolkit).pipe(
        Layer.provideMerge(projected.layer),
        Layer.provide(layerSubprocess(codeModeLimits))
      );
    })
  ).pipe(Layer.provide(devtoolsLayer())),
  tools: withStdio(
    McpServer.toolkit(tools.toolkit).pipe(Layer.provideMerge(tools.layer))
  ),
} as const;
