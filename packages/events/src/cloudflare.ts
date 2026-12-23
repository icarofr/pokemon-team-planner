import * as Cloudflare from "@alchemy.run/cloudflare";
import { Effect } from "effect";

export const eventsArchiveBucket = Effect.fn("Events.cloudflare.bucket")(
  function* eventsArchiveBucket(name?: string) {
    return yield* Cloudflare.R2.Bucket(name ?? "PokeTeamEventsBucket", {
      name: "pokemon-team-planner-events",
    });
  }
);
