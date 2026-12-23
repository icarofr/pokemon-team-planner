import { eventsOffLayer } from "@poketeam/core/events-off";
import { memoryEventsLayer } from "@poketeam/events/memory";
import { memoryFlagsLayer } from "@poketeam/flags/memory";
import { fileTeamVaultLayer } from "@poketeam/team-vault/file";
import { seededMemoryTeamVaultLayer } from "@poketeam/team-vault/memory";
import { sqliteTeamVaultLayer } from "@poketeam/team-vault/sqlite";
import { Config, Effect, Layer } from "effect";

const selectVaultLayer = (dbPath: string, vaultDir: string) => {
  if (dbPath.length > 0) {
    return sqliteTeamVaultLayer(dbPath);
  }

  if (vaultDir.length > 0) {
    return fileTeamVaultLayer(vaultDir);
  }

  return seededMemoryTeamVaultLayer;
};

export const cartridgeServicesLayer = Layer.unwrap(
  Effect.gen(function* buildCliCartridges() {
    const dbPath = yield* Config.String("TEAM_VAULT_DB_PATH").pipe(
      Config.withDefault(""),
      Effect.orElseSucceed(() => "")
    );

    const vaultDir = yield* Config.String("TEAM_VAULT_DIR").pipe(
      Config.withDefault(""),
      Effect.orElseSucceed(() => "")
    );

    const eventsEnabled = yield* Config.Boolean("EVENTS_ENABLED").pipe(
      Config.withDefault(false),
      Effect.orElseSucceed(() => false)
    );

    return Layer.mergeAll(
      selectVaultLayer(dbPath.trim(), vaultDir.trim()),
      eventsEnabled ? memoryEventsLayer : eventsOffLayer,
      memoryFlagsLayer()
    );
  })
);
