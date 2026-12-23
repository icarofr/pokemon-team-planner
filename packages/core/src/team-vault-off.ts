import { Effect, Layer } from "effect";

import { TeamVaultUnavailableError } from "./schema.js";
import { TeamVault } from "./team-vault-port.js";

const unavailable = new TeamVaultUnavailableError({
  reason: "Team Vault cartridge is detached via @poketeam/core/team-vault-off.",
});

export const teamVaultOffLayer = Layer.succeed(TeamVault, {
  delete: Effect.fn("TeamVault.off.delete")(() => Effect.fail(unavailable)),
  get: Effect.fn("TeamVault.off.get")(() => Effect.fail(unavailable)),
  list: Effect.fn("TeamVault.off.list")(() => Effect.succeed([])),
  save: Effect.fn("TeamVault.off.save")(() => Effect.fail(unavailable)),
});
