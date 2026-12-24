import { Effect, Option, Schema } from "effect";
import { Command, Router } from "effect/ui";

import { BrowserHost } from "../browser-host.js";
import { PlannerMessage } from "./message.js";

export const focusInputCommand = <Msg>(
  id: string,
  selector: string,
  noOp: () => Msg
) =>
  Command.make(id, { args: {} }, () =>
    Effect.gen(function* runFocusInput() {
      const host = yield* BrowserHost;

      yield* host.focusInput(selector);

      return noOp();
    })
  );

export const FocusSearchCmd = focusInputCommand(
  "planner/FocusSearch",
  "#pokemon-search",
  () => PlannerMessage.NoOp()
);

export const ReadInitialHashCmd = Command.make(
  "planner/ReadInitialHash",
  { args: {} },
  () =>
    Effect.gen(function* readInitialHash() {
      const host = yield* BrowserHost;
      const hash = yield* host.readHash();

      if (hash.length <= 1 || hash.startsWith("#dex-")) {
        return PlannerMessage.NoOp();
      }

      return PlannerMessage.SyncedLocation({ hash });
    })
);

export const SyncBrowserUrlCmd = Command.make(
  "planner/SyncBrowserUrl",
  {
    args: {
      scrollToTop: Schema.optionalKey(Schema.Boolean),
      url: Schema.String,
    },
  },
  ({ scrollToTop, url }) =>
    Effect.gen(function* syncBrowserUrl() {
      const host = yield* BrowserHost;

      yield* host.replaceUrl(url, scrollToTop === true);

      return PlannerMessage.NoOp();
    })
);

export class NavigateToUrlCmd extends Command.Service<NavigateToUrlCmd>()(
  "planner/NavigateToUrl",
  {
    args: { url: Schema.String },
    success: PlannerMessage.cases.NoOp,
  }
) {
  static readonly layer = this.toLayer(
    Effect.gen(function* makeNavigateToUrl() {
      const router = yield* Router.Router;

      return ({ url }) =>
        router.navigate(url).pipe(Effect.as(PlannerMessage.NoOp()));
    })
  );
}

export const ScrollToSectionCmd = Command.make(
  "planner/ScrollToSection",
  { args: { slug: Schema.NonEmptyString } },
  ({ slug }) =>
    Effect.gen(function* scrollToSection() {
      const host = yield* BrowserHost;

      yield* host.scrollToSection(slug);

      return PlannerMessage.NoOp();
    })
);

export const CopyShareUrlCmd = Command.make(
  "planner/CopyShareUrl",
  { args: { path: Schema.String } },
  ({ path }) =>
    Effect.gen(function* copyUrl() {
      const host = yield* BrowserHost;
      const copied = yield* host.copyShareUrl(path);

      return Option.match(copied, {
        onNone: () => PlannerMessage.FailedCopyShareLink(),
        onSome: (url) => PlannerMessage.CopiedShareLink({ url }),
      });
    })
);
