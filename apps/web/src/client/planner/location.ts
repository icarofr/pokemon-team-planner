import { Context, Stream } from "effect";
import { Subscription } from "effect/ui";

import { PlannerMessage } from "./message.js";
import { DEX_EXPAND_STEP } from "./transitions.js";

export const PlannerHashStream = Context.Reference<Stream.Stream<string>>(
  "@poketeam/web/PlannerHashStream",
  { defaultValue: () => Stream.never }
);

export const DexRevealStream = Context.Reference<Stream.Stream<string>>(
  "@poketeam/web/DexRevealStream",
  { defaultValue: () => Stream.never }
);

export const hashChanges = Subscription.make(
  "location-hash",
  Stream.unwrap(PlannerHashStream).pipe(
    Stream.map((hash) => PlannerMessage.SyncedLocation({ hash }))
  )
);

export const dexReveals = Subscription.make(
  "dex-reveal",
  Stream.unwrap(DexRevealStream).pipe(
    Stream.map((slug) =>
      PlannerMessage.ExpandedDexSection({ slug, step: DEX_EXPAND_STEP })
    )
  )
);
