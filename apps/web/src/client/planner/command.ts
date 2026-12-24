import { Layer } from "effect";

import { PlannerRpc } from "../rpc.js";
import { browserVaultLayer } from "../vault-layer.js";
import { NavigateToUrlCmd } from "./browser-effects.js";
import { DeleteSavedTeamCmd } from "./delete-saved-team-command.js";
import { LoadVaultCmd } from "./load-vault-command.js";
import { RandomizeTeamCmd } from "./randomize-command.js";
import { SaveTeamCmd } from "./save-team-command.js";

export {
  CopyShareUrlCmd,
  FocusSearchCmd,
  NavigateToUrlCmd,
  ReadInitialHashCmd,
  ScrollToSectionCmd,
  SyncBrowserUrlCmd,
} from "./browser-effects.js";

export { DeleteSavedTeamCmd } from "./delete-saved-team-command.js";

export { LoadVaultCmd } from "./load-vault-command.js";

export { RandomizeTeamCmd } from "./randomize-command.js";

export { SaveTeamCmd } from "./save-team-command.js";

export const plannerCommandsLayer = Layer.mergeAll(
  NavigateToUrlCmd.layer,
  RandomizeTeamCmd.layer.pipe(Layer.provide(PlannerRpc.layer)),
  Layer.mergeAll(
    LoadVaultCmd.layer,
    SaveTeamCmd.layer,
    DeleteSavedTeamCmd.layer
  ).pipe(Layer.provide(browserVaultLayer))
);
