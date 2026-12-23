import * as Cloudflare from "@alchemy.run/cloudflare";
import * as Alchemy from "alchemy";
import * as Effect from "effect/Effect";

import { Website } from "../web/src/website.js";
import {
  eventsArchiveBucket,
  flagsKvNamespace,
  teamVaultKv,
} from "./src/seams.js";

export default Alchemy.Stack(
  "PokeTeamPlanner",
  {
    providers: Cloudflare.providers(),
    state: Cloudflare.state({
      workerName: "alchemy-state-store-poketeam-planner",
    }),
  },
  Effect.gen(function* declarePokeTeamStack() {
    const vaultKv = yield* teamVaultKv();
    const eventsBucket = yield* eventsArchiveBucket();
    const flagsKv = yield* flagsKvNamespace();
    const website = yield* Website;

    return {
      eventsBucketName: eventsBucket.bucketName,
      flagsNamespaceId: flagsKv.namespaceId,
      vaultNamespaceId: vaultKv.namespaceId,
      websiteUrl: website.url,
    };
  })
);
