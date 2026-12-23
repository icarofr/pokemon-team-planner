import { describe, expect, it } from "@effect/vitest";
import { publicWebCapabilities } from "@poketeam/core";
import { Effect, Layer, Schema } from "effect";
import { HttpRouter } from "effect/http";

import { createPlannerRoutes } from "../src/server/backend.js";
import {
  parseFlagOverrides,
  serverCartridgesLayer,
} from "../src/server/seams.js";

const OpenApiPathsDocument = Schema.fromJsonString(
  Schema.Struct({
    paths: Schema.Record(Schema.String, Schema.Unknown),
  })
);

const decodeOpenApi = Schema.decodeUnknownEffect(OpenApiPathsDocument);

class SurfaceTestError extends Schema.TaggedError<
  SurfaceTestError,
  { readonly brand: unique symbol }
>()("SurfaceTestError", { reason: Schema.String }) {}

describe("Web server public surface & seams", () => {
  it("parseFlagOverrides parses JSON objects, key=value lists, and empty strings", () => {
    expect(parseFlagOverrides("")).toEqual(new Map());

    expect(
      parseFlagOverrides('{"smartRandomizer":false,"hmCoveragePanel":true}')
    ).toEqual(
      new Map([
        ["smartRandomizer", false],
        ["hmCoveragePanel", true],
      ])
    );

    expect(
      parseFlagOverrides("smartRandomizer=false, dragAndDropReorder=true")
    ).toEqual(
      new Map([
        ["smartRandomizer", false],
        ["dragAndDropReorder", true],
      ])
    );
  });

  it.effect(
    "public OpenAPI document exposes planning endpoints and omits unauthenticated shared vault mutations",
    () =>
      Effect.gen(function* testPublicOpenApi() {
        const routes = createPlannerRoutes(publicWebCapabilities).pipe(
          Layer.provide(serverCartridgesLayer)
        );

        const webHandler = HttpRouter.toWebHandler(routes, {
          disableLogger: true,
        });

        const response = yield* Effect.tryPromise({
          catch: (cause) => new SurfaceTestError({ reason: String(cause) }),
          try: () =>
            webHandler.handler(
              new Request("http://poketeam.local/openapi.json")
            ),
        });

        expect(response.status).toBe(200);

        const rawJson = yield* Effect.tryPromise({
          catch: (cause) => new SurfaceTestError({ reason: String(cause) }),
          try: () => response.text(),
        });

        const doc = yield* decodeOpenApi(rawJson);
        const paths = Object.keys(doc.paths);

        expect(paths).toContain("/listGames");
        expect(paths).toContain("/analyzeTeam");
        expect(paths).toContain("/randomizeTeam");
        expect(paths).not.toContain("/saveTeam");
        expect(paths).not.toContain("/deleteSavedTeam");
        expect(paths).not.toContain("/listSavedTeams");
        expect(paths).not.toContain("/getSavedTeam");
      })
  );
});
