import { PlannerConfig } from "@poketeam/core/config";
import { eventsOffLayer } from "@poketeam/core/events-off";
import { memoryEventsLayer } from "@poketeam/events/memory";
import { configFlagsLayer } from "@poketeam/flags/config";
import { seededMemoryTeamVaultLayer } from "@poketeam/team-vault/memory";
import { sqliteTeamVaultLayer } from "@poketeam/team-vault/sqlite";
import { Effect, Layer } from "effect";

export const cartridgeServicesLayer = Layer.unwrap(
  Effect.gen(function* buildCliCartridges() {
    const config = yield* PlannerConfig;
    const dbPath = config.teamVaultDbPath.trim();

    const vaultLayer =
      dbPath.length > 0
        ? sqliteTeamVaultLayer(dbPath)
        : seededMemoryTeamVaultLayer;

    return Layer.mergeAll(
      vaultLayer,
      config.eventsEnabled ? memoryEventsLayer : eventsOffLayer,
      configFlagsLayer
    );
  })
).pipe(Layer.provideMerge(PlannerConfig.layer), Layer.orDie);
