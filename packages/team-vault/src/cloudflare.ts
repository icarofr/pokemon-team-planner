import * as Cloudflare from "@alchemy.run/cloudflare";
import { Effect } from "effect";

export const teamVaultKv = Effect.fn("TeamVault.cloudflare.kv")(
  function* teamVaultKv(name?: string) {
    return yield* Cloudflare.KV.Namespace(name ?? "PokeTeamVaultKv", {
      title: "pokemon-team-planner-vault",
    });
  }
);
