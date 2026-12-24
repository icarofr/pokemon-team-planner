import { NodeServices } from "@effect/platform-node";
import { describe, expect, it } from "@effect/vitest";
import { publicWebContracts } from "@poketeam/core";
import { eventsOffLayer } from "@poketeam/core/events-off";
import { flagsOffLayer } from "@poketeam/core/flags-off";
import { teamVaultOffLayer } from "@poketeam/core/team-vault-off";
import {
  Effect,
  FileSystem,
  Layer,
  Option,
  Path,
  Predicate,
  Schema,
} from "effect";

import { detectWebMcpContext, plannerWebMcp } from "../src/client/web-mcp.js";
import {
  createWebHandler,
  handlePlannerRequest,
} from "../src/server/entry.server.js";
import { tryStaticResponse } from "../src/server/node-app.js";

const OpenApiPathsDocument = Schema.fromJsonString(
  Schema.Struct({
    paths: Schema.Record(Schema.String, Schema.Unknown),
  })
);

const HealthDocument = Schema.fromJsonString(
  Schema.Struct({
    status: Schema.Literal("ok"),
  })
);

const RandomizeResponse = Schema.fromJsonString(
  Schema.Struct({
    game: Schema.String,
    members: Schema.Array(Schema.Struct({ slug: Schema.String })),
  })
);

const decodeOpenApi = Schema.decodeUnknownEffect(OpenApiPathsDocument);

const decodeHealth = Schema.decodeUnknownEffect(HealthDocument);

const decodeRandomize = Schema.decodeUnknownEffect(RandomizeResponse);

class SurfaceTestError extends Schema.TaggedError<
  SurfaceTestError,
  { readonly brand: unique symbol }
>()("SurfaceTestError", { reason: Schema.String }) {}

const readText = (response: Response) =>
  Effect.tryPromise({
    catch: (cause) => new SurfaceTestError({ reason: String(cause) }),
    try: () => response.text(),
  });

const allCartridgesOffLayer = Layer.mergeAll(
  teamVaultOffLayer,
  eventsOffLayer,
  flagsOffLayer
);

describe("Web server public surface, HTTP contracts & cartridge seams", () => {
  it.effect(
    "serves /healthz (GET & HEAD), SSR pages, redirects, 405, 404, and blocks /__rat/* in production",
    () =>
      Effect.gen(function* testHttpSurface() {
        const healthGet = yield* handlePlannerRequest(
          new Request("http://poketeam.local/healthz")
        );

        expect(healthGet.status).toBe(200);
        expect(healthGet.headers.get("cache-control")).toBe("no-store");
        expect(healthGet.headers.get("x-content-type-options")).toBe("nosniff");

        const healthBody = yield* decodeHealth(yield* readText(healthGet));

        expect(healthBody.status).toBe("ok");

        const healthHead = yield* handlePlannerRequest(
          new Request("http://poketeam.local/healthz", { method: "HEAD" })
        );

        expect(healthHead.status).toBe(200);
        expect(yield* readText(healthHead)).toBe("");

        const pickerResponse = yield* handlePlannerRequest(
          new Request("http://poketeam.local/"),
          "https://custom.example/"
        );

        expect(pickerResponse.status).toBe(200);
        expect(yield* readText(pickerResponse)).toContain(
          'href="https://custom.example/"'
        );

        const planRedirect = yield* handlePlannerRequest(
          new Request("http://poketeam.local/plan")
        );

        expect(planRedirect.status).toBe(302);
        expect(planRedirect.headers.get("location")).toBe("/");

        const svResponse = yield* handlePlannerRequest(
          new Request("http://poketeam.local/plan/sv")
        );

        expect(svResponse.status).toBe(200);

        const unknownGame = yield* handlePlannerRequest(
          new Request("http://poketeam.local/plan/unknown-slug")
        );

        expect(unknownGame.status).toBe(404);
        expect(yield* readText(unknownGame)).toContain("Unknown game");

        const uppercaseGame = yield* handlePlannerRequest(
          new Request("http://poketeam.local/plan/SV")
        );

        expect(uppercaseGame.status).toBe(404);

        const docsGet = yield* handlePlannerRequest(
          new Request("http://poketeam.local/docs/")
        );

        expect(docsGet.status).toBe(200);

        const docsPost = yield* handlePlannerRequest(
          new Request("http://poketeam.local/docs", { method: "POST" })
        );

        expect(docsPost.status).toBe(405);
        expect(docsPost.headers.get("allow")).toBe("GET, HEAD");

        const devMcpGet = yield* handlePlannerRequest(
          new Request("http://poketeam.local/__rat/mcp")
        );

        expect(devMcpGet.status).toBe(404);

        const devMcpPost = yield* handlePlannerRequest(
          new Request("http://poketeam.local/__rat/mcp", { method: "POST" })
        );

        expect(devMcpPost.status).toBe(404);
      })
  );

  it.effect(
    "createWebHandler honors custom PUBLIC_ORIGIN, advertises /api/* in OpenAPI, attaches security headers, and runs with all cartridges detached",
    () =>
      Effect.gen(function* testDetachedWebSurface() {
        const webHandler = createWebHandler({
          cartridgesLayer: allCartridgesOffLayer,
        });

        const prerenderedHome = yield* webHandler.handleRequest(
          new Request("https://staging.example.com/")
        );

        expect(prerenderedHome.status).toBe(200);
        expect(yield* readText(prerenderedHome)).toContain(
          'href="https://staging.example.com/"'
        );

        const openApiResponse = yield* webHandler.handleRequest(
          new Request("https://staging.example.com/openapi.json")
        );

        expect(openApiResponse.status).toBe(200);
        expect(openApiResponse.headers.get("x-content-type-options")).toBe(
          "nosniff"
        );

        const doc = yield* decodeOpenApi(yield* readText(openApiResponse));
        const paths = Object.keys(doc.paths);

        expect(paths).toContain("/api/listGames");
        expect(paths).toContain("/api/analyzeTeam");
        expect(paths).toContain("/api/randomizeTeam");
        expect(paths).not.toContain("/api/saveTeam");
        expect(paths).not.toContain("/api/deleteSavedTeam");
        expect(paths).not.toContain("/api/listSavedTeams");
        expect(paths).not.toContain("/api/getSavedTeam");

        const randomResponse = yield* webHandler.handleRequest(
          new Request("https://staging.example.com/api/randomizeTeam", {
            body: JSON.stringify({ count: 3, game: "sv", seed: 7 }),
            headers: { "content-type": "application/json" },
            method: "POST",
          })
        );

        expect(randomResponse.status).toBe(200);
        expect(randomResponse.headers.get("x-content-type-options")).toBe(
          "nosniff"
        );

        const randomized = yield* decodeRandomize(
          yield* readText(randomResponse)
        );

        expect(randomized.game).toBe("sv");
        expect(randomized.members.length).toBe(3);
      })
  );

  it.effect(
    "tryStaticResponse serves immutable assets, prerendered pages, HEAD responses, and blocks path traversal",
    () =>
      Effect.scoped(
        Effect.gen(function* testStaticResponses() {
          const fs = yield* FileSystem.FileSystem;
          const path = yield* Path.Path;
          const root = yield* fs.makeTempDirectoryScoped();

          yield* fs.makeDirectory(path.join(root, "assets"), {
            recursive: true,
          });
          yield* fs.makeDirectory(path.join(root, "plan/sv"), {
            recursive: true,
          });
          yield* fs.writeFileString(
            path.join(root, "assets/app.js"),
            "console.log(1);"
          );
          yield* fs.writeFileString(
            path.join(root, "robots.txt"),
            "User-agent: *\n"
          );
          yield* fs.writeFileString(
            path.join(root, "plan/sv/index.html"),
            "<!DOCTYPE html><title>SV</title>"
          );

          const asset = yield* tryStaticResponse(
            root,
            "/assets/app.js",
            "",
            "GET"
          );

          expect(Option.isSome(asset)).toBe(true);

          if (Option.isSome(asset)) {
            expect(asset.value.headers["cache-control"]).toBe(
              "public, max-age=31536000, immutable"
            );
          }

          const robotsHead = yield* tryStaticResponse(
            root,
            "/robots.txt",
            "",
            "HEAD"
          );

          expect(Option.isSome(robotsHead)).toBe(true);

          if (Option.isSome(robotsHead)) {
            expect(robotsHead.value.headers["cache-control"]).toBe(
              "public, max-age=86400"
            );
          }

          const prerendered = yield* tryStaticResponse(
            root,
            "/plan/sv",
            "",
            "GET"
          );

          expect(Option.isSome(prerendered)).toBe(true);

          if (Option.isSome(prerendered)) {
            expect(prerendered.value.headers["cache-control"]).toBe("no-cache");
          }

          const uppercasePrerendered = yield* tryStaticResponse(
            root,
            "/plan/SV",
            "",
            "GET"
          );

          expect(Option.isNone(uppercasePrerendered)).toBe(true);

          const withQuery = yield* tryStaticResponse(
            root,
            "/plan/sv",
            "?x=1",
            "GET"
          );

          expect(Option.isNone(withQuery)).toBe(true);

          const traversal = yield* tryStaticResponse(
            root,
            "/assets/../../etc/passwd",
            "",
            "GET"
          );

          expect(Option.isNone(traversal)).toBe(true);
        })
      ).pipe(Effect.provide(NodeServices.layer))
  );

  it("WebMCP exposes register/answer projection and detects navigator.modelContext safely", () => {
    expect(publicWebContracts.length).toBeGreaterThan(0);
    expect(Predicate.isFunction(plannerWebMcp.register)).toBe(true);
    expect(Predicate.isFunction(plannerWebMcp.answer)).toBe(true);

    const missing = detectWebMcpContext({});

    expect(Option.isNone(missing)).toBe(true);

    const present = detectWebMcpContext({
      modelContext: {
        registerTool: () => Promise.resolve(),
      },
    });

    expect(Option.isSome(present)).toBe(true);
  });
});
