import { PlannerConfig } from "@poketeam/core/config";
import { eventsOffLayer } from "@poketeam/core/events-off";
import { memoryEventsLayer } from "@poketeam/events/memory";
import { memoryFlagsLayer, parseFlagOverrides } from "@poketeam/flags/memory";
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
      memoryFlagsLayer(parseFlagOverrides(config.flagsOverrides))
    );
  })
).pipe(Layer.provideMerge(PlannerConfig.layer), Layer.orDie);
