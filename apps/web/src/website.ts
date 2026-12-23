import * as Cloudflare from "@alchemy.run/cloudflare";
import { Effect } from "effect";

export class Website extends Cloudflare.Website.Vite<Website>()(
  "PokeTeamWebsite",
  Effect.succeed({
    assets: {
      htmlHandling: "drop-trailing-slash",
      runWorkerFirst: [
        "/rpc",
        "/rpc/*",
        "/api/*",
        "/openapi.json",
        "/docs",
        "/docs/",
      ],
    },
    main: "src/server/entry.server.ts",
    rootDir: "../web",
    workersDev: false,
  } satisfies Cloudflare.Website.ViteProps)
) {}
