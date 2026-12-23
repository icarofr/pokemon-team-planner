import { teamVaultOffLayer } from "@poketeam/core/team-vault-off";
import { browserTeamVaultLayer } from "@poketeam/team-vault/browser";
import { Effect, Layer } from "effect";

export const browserVaultLayer = Layer.unwrap(
  Effect.sync(() => {
    if ("window" in globalThis && "document" in globalThis) {
      return browserTeamVaultLayer(window.localStorage);
    }

    return teamVaultOffLayer;
  })
);
