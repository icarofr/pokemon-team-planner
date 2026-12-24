import { Layer } from "effect";

import { NavigateToUrlCmd } from "./browser-effects.js";
import { DeleteSavedTeamCmd } from "./delete-saved-team-command.js";
import { LoadVaultCmd } from "./load-vault-command.js";
import { RandomizeTeamCmd } from "./randomize-command.js";
import { SaveTeamCmd } from "./save-team-command.js";

export {
  CopyShareUrlCmd,
  FocusSearchCmd,
  focusInputCommand,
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
  RandomizeTeamCmd.layer,
  LoadVaultCmd.layer,
  SaveTeamCmd.layer,
  DeleteSavedTeamCmd.layer
);
