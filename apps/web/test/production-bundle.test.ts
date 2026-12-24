import { NodeServices } from "@effect/platform-node";
import { describe, expect, it } from "@effect/vitest";
import { Effect, FileSystem, Path } from "effect";

const FORBIDDEN_PROD_PATTERNS = [
  "@poketeam/devtools",
  "/__rat/mcp",
  "rat_call",
  "devtoolsMcpRoute",
] as const;

const webRoot = new URL("..", import.meta.url).pathname;

describe("Production bundle hygiene", () => {
  it.effect(
    "built client and server bundles exist and contain zero dev-only devtools or MCP artifacts",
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
        expect(yield* fs.exists(path.join(clientDir, "robots.txt"))).toBe(true);
        expect(yield* fs.exists(path.join(clientDir, "sitemap.xml"))).toBe(
          true
        );
        expect(yield* fs.exists(path.join(serverDir, "fetch.js"))).toBe(true);
        expect(yield* fs.exists(path.join(serverDir, "node-server.js"))).toBe(
          true
        );

        const filesToAudit = [
          path.join(serverDir, "fetch.js"),
          path.join(serverDir, "node-server.js"),
        ];

        const assetNames = yield* fs.readDirectory(assetsDir);

        for (const name of assetNames) {
          if (name.endsWith(".js")) {
            filesToAudit.push(path.join(assetsDir, name));
          }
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
