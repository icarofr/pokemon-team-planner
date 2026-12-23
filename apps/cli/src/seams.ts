import { memoryEventsLayer } from "@poketeam/events/memory";
import { memoryFlagsLayer } from "@poketeam/flags/memory";
import { seededMemoryTeamVaultLayer } from "@poketeam/team-vault/memory";
import { Layer } from "effect";

export const cartridgeServicesLayer = Layer.mergeAll(
  seededMemoryTeamVaultLayer,
  memoryEventsLayer,
  memoryFlagsLayer()
);
