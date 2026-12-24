import { Config } from "effect";

import { ConfigService } from "./config-service.js";

export const DEFAULT_PUBLIC_ORIGIN = "https://pokeplanner.icaro.fr";

export class PlannerConfig extends ConfigService.Service<PlannerConfig>()(
  "@poketeam/core/PlannerConfig",
  {
    appEnv: Config.String("APP_ENV").pipe(Config.withDefault("development")),
    eventsEnabled: Config.Boolean("EVENTS_ENABLED").pipe(
      Config.withDefault(false)
    ),
    flagsOverrides: Config.String("POKETEAM_FLAGS_OVERRIDES").pipe(
      Config.withDefault("")
    ),
    host: Config.String("HOST").pipe(Config.withDefault("0.0.0.0")),
    port: Config.Int("PORT").pipe(Config.withDefault(3000)),
    publicOrigin: Config.String("PUBLIC_ORIGIN").pipe(
      Config.withDefault(DEFAULT_PUBLIC_ORIGIN)
    ),
    teamVaultDbPath: Config.String("TEAM_VAULT_DB_PATH").pipe(
      Config.withDefault("")
    ),
  }
) {}
