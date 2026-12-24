import {
  getGameSummary,
  listAllGames,
  publicWebCapabilities,
} from "@poketeam/core";
import type { EventSink, FeatureFlags, TeamVault } from "@poketeam/core/ports";
import { Effect, Layer, Schema } from "effect";
import { HttpRouter } from "effect/http";

import { AppRoute } from "../client/routes.js";
import { createPlannerRoutes } from "./backend.js";
import { renderGamePickerHtml, renderPlannerHtml } from "./render.js";
import {
  isApiRoute,
  isDevOnlyRoute,
  isHealthRoute,
  normalizePublicOrigin,
  parsePlanGameSlug,
  SECURITY_HEADERS,
  withSecurityHeaders,
} from "./routes.js";
import { serverCartridgesLayer } from "./seams.js";

class BackendProxyError extends Schema.TaggedError<
  BackendProxyError,
  { readonly brand: unique symbol }
>()("BackendProxyError", {
  cause: Schema.Unknown,
  pathname: Schema.String,
}) {}

const htmlResponse = (html: string, method: string, status = 200): Response =>
  new Response(method === "HEAD" ? null : html, {
    headers: {
      ...SECURITY_HEADERS,
      "cache-control": "no-cache",
      "content-type": "text/html; charset=utf-8",
    },
    status,
  });

const healthResponse = (method: string): Response =>
  new Response(method === "HEAD" ? null : JSON.stringify({ status: "ok" }), {
    headers: {
      ...SECURITY_HEADERS,
      "cache-control": "no-store",
      "content-type": "application/json; charset=utf-8",
    },
    status: 200,
  });

const methodNotAllowedResponse = (): Response =>
  new Response("Method Not Allowed", {
    headers: {
      ...SECURITY_HEADERS,
      allow: "GET, HEAD",
      "content-type": "text/plain; charset=utf-8",
    },
    status: 405,
  });

const styledShellPage = (options: {
  readonly body: string;
  readonly heading: string;
  readonly title: string;
}): string => `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="theme-color" content="#b81b32">
    <title>${options.title}</title>
    <link rel="icon" href="/favicon.ico">
    <style>
      :root{color-scheme:light dark;--bg:#eef3f8;--surface:#ffffff;--ink:#141c2b;--muted:#526078;--rail:#b81b32;--rule:#d3dde9;--accent:#1b54bf}
      @media(prefers-color-scheme:dark){:root{--bg:#0f141e;--surface:#182132;--ink:#f2f5fb;--muted:#93a3bd;--rail:#9b162a;--rule:#273247;--accent:#7ab0ff}}
      *{box-sizing:border-box}
      body{margin:0;background:var(--bg);color:var(--ink);font-family:system-ui,-apple-system,BlinkMacSystemFont,sans-serif;line-height:1.55}
      header{height:56px;background:var(--rail);color:#fff;display:flex;align-items:center;padding:0 24px}
      header a{color:#fff;text-decoration:none;font-weight:700;letter-spacing:-0.02em}
      main{max-width:48rem;margin:40px auto;padding:0 20px}
      .card{background:var(--surface);border:1px solid var(--rule);border-radius:16px;padding:28px}
      h1{margin:0 0 12px;font-size:1.875rem;letter-spacing:-0.025em}
      p{margin:0 0 16px;color:var(--muted)}
      .actions{display:flex;flex-wrap:wrap;gap:12px;margin-top:20px}
      .btn{display:inline-flex;align-items:center;height:38px;padding:0 16px;border-radius:9999px;font-weight:600;font-size:14px;text-decoration:none}
      .btn-primary{background:var(--rail);color:#fff}
      .btn-secondary{border:1px solid var(--rule);color:var(--ink)}
      code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:0.85em}
    </style>
  </head>
  <body>
    <header><a href="/">Pokémon Team Planner</a></header>
    <main>
      <div class="card">
        <h1>${options.heading}</h1>
        ${options.body}
      </div>
    </main>
  </body>
</html>`;

const openApiDocsHtml = styledShellPage({
  body: `<p>Public planning capabilities are projected from one typed Effect Schema contract onto Browser RPC, WebMCP, and HTTP/OpenAPI 3.1. Personal web squads stay private on each visitor's device via the browser Team Vault adapter; CLI, MCP, and Code Mode surfaces mount durable SQLite vault CRUD.</p>
        <p>Endpoints: <code>GET /healthz</code> · <code>GET /openapi.json</code> · <code>POST /rpc</code> · <code>POST /api/*</code></p>
        <div class="actions">
          <a class="btn btn-primary" href="/openapi.json">OpenAPI 3.1 JSON</a>
          <a class="btn btn-secondary" href="/">Back to Planner</a>
        </div>`,
  heading: "Pokémon Team Planner API",
  title: "API — Pokémon Team Planner",
});

const notFoundHtml = styledShellPage({
  body: `<p>That planner route does not exist.</p>
        <div class="actions"><a class="btn btn-primary" href="/">Back to Game Picker</a></div>`,
  heading: "Page not found",
  title: "404 — Pokémon Team Planner",
});

const resolveRequestOrigin = (
  url: URL,
  explicitOrigin: string | undefined,
  defaultOrigin: string | undefined
): string => {
  if (explicitOrigin !== undefined && explicitOrigin.trim().length > 0) {
    return normalizePublicOrigin(explicitOrigin);
  }

  if (defaultOrigin !== undefined && defaultOrigin.trim().length > 0) {
    return normalizePublicOrigin(defaultOrigin);
  }

  if (url.protocol === "https:" || url.protocol === "http:") {
    return normalizePublicOrigin(url.origin);
  }

  return normalizePublicOrigin();
};

export interface WebHandlerOptions {
  readonly cartridgesLayer?: Layer.Layer<EventSink | FeatureFlags | TeamVault>;
  readonly publicOrigin?: string;
}

export const createWebHandler = (options: WebHandlerOptions = {}) => {
  const apiRoutes = createPlannerRoutes(publicWebCapabilities).pipe(
    Layer.provide(options.cartridgesLayer ?? serverCartridgesLayer)
  );

  const apiWebHandler = HttpRouter.toWebHandler(apiRoutes, {
    disableLogger: true,
  });

  const handleRequest = Effect.fn("web.handlePlannerRequest")(
    function* handleRequest(request: Request, publicOrigin?: string) {
      const url = new URL(request.url);
      const method = request.method.toUpperCase();

      const origin = resolveRequestOrigin(
        url,
        publicOrigin,
        options.publicOrigin
      );

      if (isDevOnlyRoute(url.pathname)) {
        return htmlResponse(notFoundHtml, method, 404);
      }

      if (isApiRoute(url.pathname)) {
        const proxied = yield* Effect.tryPromise({
          catch: (cause) =>
            new BackendProxyError({ cause, pathname: url.pathname }),
          try: () => apiWebHandler.handler(request),
        }).pipe(
          Effect.map(withSecurityHeaders),
          Effect.catchTag("BackendProxyError", (error) =>
            Effect.logError("Web API proxy failed", error).pipe(
              Effect.as(
                withSecurityHeaders(
                  new Response("Backend error", {
                    headers: { "content-type": "text/plain; charset=utf-8" },
                    status: 500,
                  })
                )
              )
            )
          )
        );

        return proxied;
      }

      if (method !== "GET" && method !== "HEAD") {
        return methodNotAllowedResponse();
      }

      if (isHealthRoute(url.pathname)) {
        return healthResponse(method);
      }

      if (url.pathname === "/docs" || url.pathname === "/docs/") {
        return htmlResponse(openApiDocsHtml, method, 200);
      }

      if (url.pathname === "/") {
        const html = yield* renderGamePickerHtml(origin).pipe(Effect.orDie);

        return htmlResponse(html, method, 200);
      }

      if (url.pathname === "/plan" || url.pathname === "/plan/") {
        return new Response(null, {
          headers: { ...SECURITY_HEADERS, location: "/" },
          status: 302,
        });
      }

      const gameSlug = parsePlanGameSlug(url.pathname);

      if (gameSlug !== undefined) {
        if (getGameSummary(gameSlug) === undefined) {
          return htmlResponse(
            styledShellPage({
              body: `<p>No Pokémon game matched <code>${gameSlug}</code>.</p>
        <div class="actions"><a class="btn btn-primary" href="/">Choose a game</a></div>`,
              heading: "Unknown game",
              title: "404 — Pokémon Team Planner",
            }),
            method,
            404
          );
        }

        const html = yield* renderPlannerHtml(gameSlug, origin).pipe(
          Effect.orDie
        );

        return htmlResponse(html, method, 200);
      }

      return htmlResponse(notFoundHtml, method, 404);
    }
  );

  return {
    fetch: (request: Request): Promise<Response> =>
      Effect.runPromise(handleRequest(request)),
    handleRequest,
  } as const;
};

const defaultWebHandler = createWebHandler();

export const handlePlannerRequest = defaultWebHandler.handleRequest;

export const prerenderPaths: readonly string[] = [
  AppRoute.Home.href(),
  "/docs",
  ...listAllGames().map((game) =>
    AppRoute.Plan.href({ params: { gameSlug: game.slug } })
  ),
];

export default {
  fetch: defaultWebHandler.fetch,
};
