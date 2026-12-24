import { DEFAULT_PUBLIC_ORIGIN } from "@poketeam/core/config";
import { Effect, FileSystem, Option, Path } from "effect";
import { HttpServerRequest, HttpServerResponse } from "effect/http";

import { handlePlannerRequest } from "./entry.server.js";
import {
  cacheControlFor,
  contentTypeFor,
  isDirectStaticPath,
  prerenderCandidateFor,
} from "./routes.js";

const readStaticCandidate = Effect.fn("web.node.readStaticCandidate")(
  function* readStaticCandidate(
    clientRoot: string,
    relativePath: string,
    pathname: string,
    method: string
  ) {
    const fs = yield* FileSystem.FileSystem;
    const path = yield* Path.Path;
    const candidate = path.resolve(clientRoot, relativePath);

    if (
      candidate !== clientRoot &&
      !candidate.startsWith(`${clientRoot}${path.sep}`)
    ) {
      return Option.none<HttpServerResponse.HttpServerResponse>();
    }

    const exists = yield* fs
      .exists(candidate)
      .pipe(Effect.orElseSucceed(() => false));

    if (!exists) {
      return Option.none<HttpServerResponse.HttpServerResponse>();
    }

    const bytes = yield* fs.readFile(candidate).pipe(
      Effect.asSome,
      Effect.orElseSucceed(() => Option.none<Uint8Array>())
    );

    if (Option.isNone(bytes)) {
      return Option.none<HttpServerResponse.HttpServerResponse>();
    }

    const ext = path.extname(candidate);
    const contentType = contentTypeFor(ext);

    return Option.some(
      HttpServerResponse.uint8Array(
        method === "HEAD" ? new Uint8Array() : bytes.value,
        {
          contentType,
          headers: {
            "cache-control": cacheControlFor(pathname),
            "referrer-policy": "strict-origin-when-cross-origin",
            "x-content-type-options": "nosniff",
          },
          status: 200,
        }
      )
    );
  }
);

export const tryStaticResponse = Effect.fn("web.node.tryStatic")(
  function* tryStaticResponse(
    clientRoot: string,
    pathname: string,
    search: string,
    method: string
  ) {
    if (isDirectStaticPath(pathname)) {
      return yield* readStaticCandidate(
        clientRoot,
        pathname.slice(1),
        pathname,
        method
      );
    }

    if (search.length === 0) {
      const prerendered = prerenderCandidateFor(pathname);

      if (prerendered !== undefined) {
        return yield* readStaticCandidate(
          clientRoot,
          prerendered,
          pathname,
          method
        );
      }
    }

    return Option.none<HttpServerResponse.HttpServerResponse>();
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
        Effect.asSome,
        Effect.orElseSucceed(() => Option.none<ArrayBuffer>())
      )
    : Option.none<ArrayBuffer>();

  const init: RequestInit = Option.isSome(body)
    ? { body: body.value, headers, method: request.method }
    : { headers, method: request.method };

  return new Request(url, init);
});

export const createNodeWebApp = Effect.fnUntraced(function* handleNodeRequest(
  clientRoot: string,
  publicOrigin?: string
) {
  const request = yield* HttpServerRequest.HttpServerRequest;

  if (!request.url.startsWith("/") || request.url.startsWith("//")) {
    return HttpServerResponse.text("Bad Request", { status: 400 });
  }

  const url = new URL(
    `http://${request.headers.host ?? "127.0.0.1:3000"}${request.url}`
  );

  const method = request.method.toUpperCase();

  if (method === "GET" || method === "HEAD") {
    const staticHit = yield* tryStaticResponse(
      clientRoot,
      url.pathname,
      url.search,
      method
    );

    if (Option.isSome(staticHit)) {
      return staticHit.value;
    }
  }

  const webRequest = yield* toWebRequest(request);

  const webResponse = yield* handlePlannerRequest(
    webRequest,
    publicOrigin ?? DEFAULT_PUBLIC_ORIGIN
  );

  return HttpServerResponse.fromWeb(webResponse);
});
