import { toRpcGroup } from "@poketeam/capability/rpc-group";
import { browserRpcContracts } from "@poketeam/core/contracts";
import { Context, Effect, Layer } from "effect";
import { FetchHttpClient } from "effect/http";
import { RpcClient, RpcSerialization } from "effect/rpc";

export const plannerRpcGroup = toRpcGroup(browserRpcContracts);

export const plannerRpcProtocol = RpcClient.layerProtocolHttp({
  url: "/rpc",
}).pipe(Layer.provide([FetchHttpClient.layer, RpcSerialization.layerJson]));

const make = Effect.gen(function* makePlannerRpc() {
  const client = yield* RpcClient.make(plannerRpcGroup.group).pipe(
    Effect.provide(plannerRpcProtocol)
  );

  return client;
});

export class PlannerRpc extends Context.Service<
  PlannerRpc,
  Effect.Success<typeof make>
>()("@poketeam/web/client/rpc/PlannerRpc", { make }) {
  static readonly layer = Layer.effect(this, this.make);
}
