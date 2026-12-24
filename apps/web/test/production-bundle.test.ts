import { NodeServices } from "@effect/platform-node";
import { describe, expect, it } from "@effect/vitest";
import { listAllGames } from "@poketeam/core/games";
import { Effect, FileSystem, Path } from "effect";

const FORBIDDEN_PROD_PATTERNS = [
  "@poketeam/devtools",
  "/__rat/mcp",
  "rat_call",
  "devtoolsMcpRoute",
] as const;

const MAX_APP_ENTRY_BYTES = 200_000;

const MAX_CLIENT_CHUNK_BYTES = 500_000;

const webRoot = new URL("..", import.meta.url).pathname;

describe("Production bundle hygiene & SPA per-game code splitting", () => {
  it.effect(
    "built SPA bundles exclude dev-only artifacts, split per-game dex chunks, and preload only the active game",
    () =>
      Effect.gen(function* testProdBundles() {
        const fs = yield* FileSystem.FileSystem;
        const path = yield* Path.Path;
        const clientDir = path.join(webRoot, "dist/client");
        const serverDir = path.join(webRoot, "dist/server");
        const assetsDir = path.join(clientDir, "assets");

        expect(yield* fs.exists(path.join(clientDir, "index.html"))).toBe(true);
        expect(
          yield* fs.exists(path.join(clientDir, "plan/sv/index.html"))
        ).toBe(true);
        expect(
          yield* fs.exists(path.join(clientDir, "plan/rby/index.html"))
        ).toBe(true);
        expect(yield* fs.exists(path.join(clientDir, "robots.txt"))).toBe(true);
        expect(yield* fs.exists(path.join(clientDir, "sitemap.xml"))).toBe(
          true
        );
        expect(yield* fs.exists(path.join(serverDir, "fetch.js"))).toBe(true);
        expect(yield* fs.exists(path.join(serverDir, "node-server.js"))).toBe(
          true
        );
        expect(yield* fs.exists(path.join(serverDir, "img"))).toBe(false);

        const filesToAudit = [
          path.join(serverDir, "fetch.js"),
          path.join(serverDir, "node-server.js"),
        ];

        const assetNames = yield* fs.readDirectory(assetsDir);
        let appEntrySize = 0;
        let maxChunkSize = 0;

        for (const name of assetNames) {
          if (name.endsWith(".js")) {
            const fullPath = path.join(assetsDir, name);
            const info = yield* fs.stat(fullPath);
            const size = Number(info.size);

            filesToAudit.push(fullPath);
            maxChunkSize = Math.max(maxChunkSize, size);

            if (name.startsWith("app-effect-ui-")) {
              appEntrySize = size;
            }
          }
        }

        expect(appEntrySize).toBeGreaterThan(0);
        expect(appEntrySize).toBeLessThan(MAX_APP_ENTRY_BYTES);
        expect(maxChunkSize).toBeLessThan(MAX_CLIENT_CHUNK_BYTES);

        const homeHtml = yield* fs.readFileString(
          path.join(clientDir, "index.html")
        );

        const svHtml = yield* fs.readFileString(
          path.join(clientDir, "plan/sv/index.html")
        );

        const rbyHtml = yield* fs.readFileString(
          path.join(clientDir, "plan/rby/index.html")
        );

        expect(homeHtml).toMatch(
          /rel="modulepreload"[^>]+effect-vendor-[A-Za-z0-9_-]+\.js/u
        );
        expect(homeHtml).not.toMatch(
          /rel="modulepreload"[^>]+sv-[A-Za-z0-9_-]+\.js/u
        );
        expect(svHtml).toMatch(
          /rel="modulepreload"[^>]+sv-[A-Za-z0-9_-]+\.js/u
        );
        expect(svHtml).not.toMatch(
          /rel="modulepreload"[^>]+rby-[A-Za-z0-9_-]+\.js/u
        );
        expect(rbyHtml).toMatch(
          /rel="modulepreload"[^>]+rby-[A-Za-z0-9_-]+\.js/u
        );

        for (const game of listAllGames()) {
          const matchedChunk = assetNames.some(
            (name) => name.startsWith(`${game.slug}-`) && name.endsWith(".js")
          );

          expect(matchedChunk).toBe(true);
        }

        for (const filePath of filesToAudit) {
          const source = yield* fs.readFileString(filePath);

          for (const forbidden of FORBIDDEN_PROD_PATTERNS) {
            expect(source).not.toContain(forbidden);
          }
        }
      }).pipe(Effect.provide(NodeServices.layer))
  );
});
