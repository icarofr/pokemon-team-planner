import { toHttpApi, toRpc } from "@poketeam/capability";
import type { AnyCapability } from "@poketeam/capability";
import * as AlchemyHttp from "alchemy/Http";
import { Layer } from "effect";
import { HttpApiBuilder } from "effect/http-api";
import * as RpcSerialization from "effect/rpc/RpcSerialization";
import * as RpcServer from "effect/rpc/RpcServer";

export const createPlannerRoutes = <
  const Caps extends readonly AnyCapability[],
>(
  caps: Caps
) => {
  const httpProjection = toHttpApi("PokeTeamPlanner", caps);
  const rpcProjection = toRpc(caps);

  return Layer.mergeAll(
    HttpApiBuilder.layer(httpProjection.api, {
      openapiPath: "/openapi.json",
    }).pipe(
      Layer.provide(httpProjection.layer),
      Layer.provide(AlchemyHttp.Platform)
    ),
    RpcServer.layerHttp({
      group: rpcProjection.group,
      path: "/rpc",
      protocol: "http",
    }).pipe(
      Layer.provide(rpcProjection.layer),
      Layer.provide(RpcSerialization.layerJson)
    )
  );
};

export const rewriteApiRequest = (request: Request): Request => {
  const url = new URL(request.url);

  if (!url.pathname.startsWith("/api/")) {
    return request;
  }

  return new Request(
    new URL(url.pathname.slice(4) + url.search, url.origin),
    request
  );
};
