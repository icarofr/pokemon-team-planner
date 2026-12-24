import { PlannerConfig } from "@poketeam/core/config";
import { Layer } from "effect";

import { webEventsLayer } from "./events-seam.js";
import { webFlagsLayer } from "./flags-seam.js";
import { webTeamVaultLayer } from "./team-vault-seam.js";

export const serverCartridgesLayer = Layer.mergeAll(
  webTeamVaultLayer,
  webEventsLayer,
  webFlagsLayer
).pipe(Layer.provideMerge(PlannerConfig.layer), Layer.orDie);
