// @effect-diagnostics-next-line nodeBuiltinImport:off -- NodeHttpServer.layer requires a node:http server factory.
import { createServer } from "node:http";

import {
  NodeHttpServer,
  NodeRuntime,
  NodeServices,
} from "@effect/platform-node";
import { Config, Effect, FileSystem, Layer, Option, Path } from "effect";
import { HttpServer, HttpServerRequest, HttpServerResponse } from "effect/http";

import { handlePlannerRequest } from "./entry.server.js";

const CONTENT_TYPES = new Map<string, string>([
  [".css", "text/css; charset=utf-8"],
  [".gif", "image/gif"],
  [".html", "text/html; charset=utf-8"],
  [".ico", "image/x-icon"],
  [".js", "text/javascript; charset=utf-8"],
  [".json", "application/json; charset=utf-8"],
  [".png", "image/png"],
  [".svg", "image/svg+xml"],
  [".webp", "image/webp"],
  [".woff2", "font/woff2"],
]);

const cacheControlFor = (pathname: string): string => {
  if (pathname.startsWith("/assets/")) {
    return "public, max-age=31536000, immutable";
  }

  if (pathname.startsWith("/img/") || pathname === "/favicon.ico") {
    return "public, max-age=86400";
  }

  return "no-cache";
};

const isStaticPath = (pathname: string): boolean =>
  pathname.startsWith("/assets/") ||
  pathname.startsWith("/img/") ||
  pathname === "/favicon.ico";

const tryStaticResponse = Effect.fn("web.node.tryStatic")(
  function* tryStaticResponse(clientRoot: string, pathname: string) {
    if (!isStaticPath(pathname)) {
      return Option.none<HttpServerResponse.HttpServerResponse>();
    }

    const fs = yield* FileSystem.FileSystem;
    const path = yield* Path.Path;
    const candidate = path.resolve(clientRoot, pathname.slice(1));

    if (!candidate.startsWith(`${clientRoot}${path.sep}`)) {
      return Option.none<HttpServerResponse.HttpServerResponse>();
    }

    const exists = yield* fs
      .exists(candidate)
      .pipe(Effect.orElseSucceed(() => false));

    if (!exists) {
      return Option.none<HttpServerResponse.HttpServerResponse>();
    }

    const bytes = yield* fs.readFile(candidate).pipe(
      Effect.map(Option.some),
      Effect.orElseSucceed(() => Option.none<Uint8Array>())
    );

    if (Option.isNone(bytes)) {
      return Option.none<HttpServerResponse.HttpServerResponse>();
    }

    const ext = path.extname(candidate).toLowerCase();
    const contentType = CONTENT_TYPES.get(ext) ?? "application/octet-stream";

    return Option.some(
      HttpServerResponse.uint8Array(bytes.value, {
        contentType,
        headers: { "cache-control": cacheControlFor(pathname) },
        status: 200,
      })
    );
  }
);

const toWebRequest = Effect.fn("web.node.toWebRequest")(function* toWebRequest(
  request: HttpServerRequest.HttpServerRequest
) {
  const host = request.headers.host ?? "127.0.0.1:3000";
  const url = new URL(`http://${host}${request.url}`);
  const headers = new Headers();

  for (const [name, value] of Object.entries(request.headers)) {
    if (value !== undefined) {
      headers.set(name, value);
    }
  }

  const hasBody = request.method !== "GET" && request.method !== "HEAD";

  const body = hasBody
    ? yield* request.arrayBuffer.pipe(
        Effect.map(Option.some),
        Effect.orElseSucceed(() => Option.none<ArrayBuffer>())
      )
    : Option.none<ArrayBuffer>();

  const init: RequestInit = Option.isSome(body)
    ? { body: body.value, headers, method: request.method }
    : { headers, method: request.method };

  return new Request(url, init);
});

const serverLayer = Layer.unwrap(
  Effect.gen(function* buildProductionServer() {
    const path = yield* Path.Path;

    const host = yield* Config.String("HOST").pipe(
      Config.withDefault("0.0.0.0"),
      Effect.orElseSucceed(() => "0.0.0.0")
    );

    const port = yield* Config.Int("PORT").pipe(
      Config.withDefault(3000),
      Effect.orElseSucceed(() => 3000)
    );

    const clientRoot = path.resolve(
      new URL("../client", import.meta.url).pathname
    );

    const app = Effect.gen(function* handleRequest() {
      const request = yield* HttpServerRequest.HttpServerRequest;

      if (!request.url.startsWith("/") || request.url.startsWith("//")) {
        return HttpServerResponse.text("Bad Request", { status: 400 });
      }

      const url = new URL(
        `http://${request.headers.host ?? "127.0.0.1:3000"}${request.url}`
      );

      if (request.method === "GET" || request.method === "HEAD") {
        const staticHit = yield* tryStaticResponse(clientRoot, url.pathname);

        if (Option.isSome(staticHit)) {
          return staticHit.value;
        }
      }

      const webRequest = yield* toWebRequest(request);
      const webResponse = yield* handlePlannerRequest(webRequest);

      return HttpServerResponse.fromWeb(webResponse);
    });

    return HttpServer.serve(app).pipe(
      HttpServer.withLogAddress,
      Layer.provide(NodeHttpServer.layer(() => createServer(), { host, port }))
    );
  })
).pipe(Layer.provide(NodeServices.layer));

NodeRuntime.runMain(Layer.launch(serverLayer));
