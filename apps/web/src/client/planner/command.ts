import { Effect, Layer, Schema } from "effect";
import { Command } from "effect/ui";

import { PlannerRpc } from "../rpc.js";
import { browserVaultLayer } from "../vault-layer.js";
import { DeleteSavedTeamCmd } from "./delete-saved-team-command.js";
import { LoadVaultCmd } from "./load-vault-command.js";
import { PlannerMessage } from "./message.js";
import { RandomizeTeamCmd } from "./randomize-command.js";
import { SaveTeamCmd } from "./save-team-command.js";

export { DeleteSavedTeamCmd } from "./delete-saved-team-command.js";

export { LoadVaultCmd } from "./load-vault-command.js";

export { RandomizeTeamCmd } from "./randomize-command.js";

export { SaveTeamCmd } from "./save-team-command.js";

export const FocusSearchCmd = Command.make(
  "planner/FocusSearch",
  { args: {} },
  () =>
    Effect.sync(() => {
      if ("document" in globalThis) {
        const input = document.querySelector<HTMLInputElement>(
          "#pokemon-search, #game-search"
        );

        input?.focus();
        input?.select();
      }

      return PlannerMessage.NoOp();
    })
);

export const SyncBrowserUrlCmd = Command.make(
  "planner/SyncBrowserUrl",
  { args: { url: Schema.String } },
  ({ url }) =>
    Effect.sync(() => {
      if ("window" in globalThis) {
        window.history.replaceState(window.history.state, "", url);
      }

      return PlannerMessage.NoOp();
    })
);

export const CopyShareUrlCmd = Command.make(
  "planner/CopyShareUrl",
  { args: { path: Schema.String } },
  ({ path }) =>
    Effect.gen(function* copyUrl() {
      if (!("window" in globalThis)) {
        return PlannerMessage.FailedCopyShareLink();
      }

      const fullUrl = new URL(path, window.location.origin).toString();

      if (navigator.clipboard === undefined) {
        return PlannerMessage.CopiedShareLink({ url: fullUrl });
      }

      return yield* Effect.tryPromise({
        catch: () => PlannerMessage.FailedCopyShareLink(),
        try: () => navigator.clipboard.writeText(fullUrl),
      }).pipe(
        Effect.as(PlannerMessage.CopiedShareLink({ url: fullUrl })),
        Effect.orElseSucceed(() =>
          PlannerMessage.CopiedShareLink({ url: fullUrl })
        )
      );
    })
);

export const plannerCommandsLayer = Layer.mergeAll(
  RandomizeTeamCmd.layer.pipe(Layer.provide(PlannerRpc.layer)),
  Layer.mergeAll(
    LoadVaultCmd.layer,
    SaveTeamCmd.layer,
    DeleteSavedTeamCmd.layer
  ).pipe(Layer.provide(browserVaultLayer))
);
