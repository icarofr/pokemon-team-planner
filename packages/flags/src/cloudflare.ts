import * as Cloudflare from "@alchemy.run/cloudflare";
import { Effect } from "effect";

export const flagsKvNamespace = Effect.fn("Flags.cloudflare.kv")(
  function* flagsKvNamespace(name?: string) {
    return yield* Cloudflare.KV.Namespace(name ?? "PokeTeamFlagsKv", {
      title: "pokemon-team-planner-flags",
    });
  }
);
