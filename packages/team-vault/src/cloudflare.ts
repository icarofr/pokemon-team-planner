import * as Cloudflare from "@alchemy.run/cloudflare";
import { Effect } from "effect";

export const teamVaultMigrationsDirectory = new URL(
  "../migrations",
  import.meta.url
).pathname;

export const teamVaultDatabase = Effect.fn("TeamVault.cloudflare.d1")(
  function* teamVaultDatabase(name?: string) {
    return yield* Cloudflare.D1.Database(name ?? "PokeTeamVaultDb", {
      migrations: teamVaultMigrationsDirectory,
    });
  }
);
