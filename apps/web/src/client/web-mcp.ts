import { toWebMcp } from "@poketeam/capability/web-mcp";
import type { WebMcpContext } from "@poketeam/capability/web-mcp";
import { publicWebContracts } from "@poketeam/core/contracts";
import { Effect, Option, Predicate, Schema } from "effect";
import { RpcClient } from "effect/rpc";

import { plannerRpcGroup, plannerRpcProtocol } from "./rpc.js";

export const plannerWebMcp = toWebMcp(publicWebContracts);

const ModelContextCarrier = Schema.Struct({
  modelContext: Schema.declare<WebMcpContext>(
    (input): input is WebMcpContext =>
      Predicate.isObject(input) &&
      "registerTool" in input &&
      Predicate.isFunction(input.registerTool)
  ),
});

const decodeModelContext = Schema.decodeUnknownOption(ModelContextCarrier);

export type WebMcpNavigator =
  | Navigator
  | { readonly modelContext?: WebMcpContext | undefined };

export const detectWebMcpContext = (
  nav: WebMcpNavigator
): Option.Option<WebMcpContext> =>
  decodeModelContext(nav).pipe(Option.map(({ modelContext }) => modelContext));

export const registerPlannerWebMcp = Effect.fn("web.registerPlannerWebMcp")(
  function* registerPlannerWebMcp(context: WebMcpContext, signal: AbortSignal) {
    const call = yield* RpcClient.make(plannerRpcGroup.group).pipe(
      Effect.provide(plannerRpcProtocol)
    );

    yield* plannerWebMcp.register(context, call, { signal });
  }
);
