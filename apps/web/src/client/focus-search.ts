import { Effect } from "effect";
import { Command } from "effect/ui";

export const focusSearchCommand = <Msg>(
  id: string,
  selector: string,
  noOp: () => Msg
) =>
  Command.make(id, { args: {} }, () =>
    Effect.sync(() => {
      if ("document" in globalThis) {
        const input = document.querySelector<HTMLInputElement>(selector);

        input?.focus();
        input?.select();
      }

      return noOp();
    })
  );
