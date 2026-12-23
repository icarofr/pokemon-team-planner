import { toHttpApi, toRpc } from "@poketeam/capability";
import { capabilities, getGameSummary } from "@poketeam/core";
import * as AlchemyHttp from "alchemy/Http";
import { Effect, Layer } from "effect";
import { HttpRouter } from "effect/http";
import { HttpApiBuilder } from "effect/http-api";
import * as RpcSerialization from "effect/rpc/RpcSerialization";
import * as RpcServer from "effect/rpc/RpcServer";

import { renderPlannerHtml } from "./render.js";
import { serverCartridgesLayer } from "./seams.js";

const httpProjection = toHttpApi("PokeTeamPlanner", capabilities);

const rpcProjection = toRpc(capabilities);

const apiRoutes = Layer.mergeAll(
  HttpApiBuilder.layer(httpProjection.api, {
    openapiPath: "/openapi.json",
  }).pipe(
    Layer.provide(httpProjection.layer),
    Layer.provide(AlchemyHttp.Platform)
  ),
  RpcServer.layerHttp({
    group: rpcProjection.group,
    path: "/rpc",
    protocol: "http",
  }).pipe(
    Layer.provide(rpcProjection.layer),
    Layer.provide(RpcSerialization.layerJson)
  )
).pipe(Layer.provide(serverCartridgesLayer));

const apiWebHandler = HttpRouter.toWebHandler(apiRoutes, {
  disableLogger: true,
});

const isApiRoute = (pathname: string): boolean =>
  pathname === "/rpc" ||
  pathname.startsWith("/rpc/") ||
  pathname === "/openapi.json" ||
  pathname.startsWith("/api/");

const parsePlanGameSlug = (pathname: string): string | undefined => {
  const match = /^\/plan\/(?<game>[a-z0-9_]+)\/?$/iu.exec(pathname);

  return match?.groups?.game;
};

const htmlResponse = (html: string, status = 200): Response =>
  new Response(html, {
    headers: {
      "cache-control": "no-cache",
      "content-type": "text/html; charset=utf-8",
    },
    status,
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
    <title>${options.title}</title>
    <link rel="icon" href="/favicon.ico">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@600;700&family=Figtree:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap">
    <style>
      :root{color-scheme:light dark;--bg:#eef3f8;--surface:#ffffff;--ink:#141c2b;--muted:#526078;--rail:#b81b32;--rule:#d3dde9;--accent:#1b54bf}
      @media(prefers-color-scheme:dark){:root{--bg:#0f141e;--surface:#182132;--ink:#f2f5fb;--muted:#93a3bd;--rail:#9b162a;--rule:#273247;--accent:#7ab0ff}}
      *{box-sizing:border-box}
      body{margin:0;background:var(--bg);color:var(--ink);font-family:"Figtree",system-ui,sans-serif;line-height:1.55}
      header{height:56px;background:var(--rail);color:#fff;display:flex;align-items:center;padding:0 24px}
      header a{color:#fff;text-decoration:none;font-family:"Bricolage Grotesque",sans-serif;font-weight:700;letter-spacing:-0.02em}
      main{max-width:48rem;margin:40px auto;padding:0 20px}
      .card{background:var(--surface);border:1px solid var(--rule);border-radius:16px;padding:28px}
      h1{margin:0 0 12px;font-family:"Bricolage Grotesque",sans-serif;font-size:1.875rem;letter-spacing:-0.025em}
      p{margin:0 0 16px;color:var(--muted)}
      .actions{display:flex;flex-wrap:wrap;gap:12px;margin-top:20px}
      .btn{display:inline-flex;align-items:center;height:38px;padding:0 16px;border-radius:9999px;font-weight:600;font-size:14px;text-decoration:none}
      .btn-primary{background:var(--rail);color:#fff}
      .btn-secondary{border:1px solid var(--rule);color:var(--ink)}
      code{font-family:"JetBrains Mono",monospace;font-size:0.85em}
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
  body: `<p>Every planner capability is projected from one typed Effect Schema contract onto Browser RPC, HTTP/OpenAPI 3.1, CLI, MCP, and Code Mode.</p>
        <p>Endpoints: <code>GET /openapi.json</code> · <code>POST /rpc</code> · <code>GET /api/*</code></p>
        <div class="actions">
          <a class="btn btn-primary" href="/openapi.json">OpenAPI 3.1 JSON</a>
          <a class="btn btn-secondary" href="/">Back to Planner</a>
        </div>`,
  heading: "Pokémon Team Planner API",
  title: "API — Pokémon Team Planner",
});

export const handlePlannerRequest = Effect.fn("web.handlePlannerRequest")(
  function* handlePlannerRequest(request: Request) {
    const url = new URL(request.url);

    if (url.pathname === "/docs" || url.pathname === "/docs/") {
      return htmlResponse(openApiDocsHtml, 200);
    }

    if (isApiRoute(url.pathname)) {
      const normalizedUrl = url.pathname.startsWith("/api/")
        ? new URL(url.pathname.slice(4) + url.search, url.origin)
        : url;

      const forwarded =
        normalizedUrl.href === url.href
          ? request
          : new Request(normalizedUrl, request);

      return yield* Effect.tryPromise({
        catch: () => new Response("Backend error", { status: 500 }),
        try: () => apiWebHandler.handler(forwarded),
      }).pipe(Effect.catch((error) => Effect.succeed(error)));
    }

    if (
      url.pathname === "/" ||
      url.pathname === "/plan" ||
      url.pathname === "/plan/"
    ) {
      const html = yield* renderPlannerHtml({ initialMembers: [] }).pipe(
        Effect.orDie
      );

      return htmlResponse(html, 200);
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
          404
        );
      }

      const html = yield* renderPlannerHtml({
        initialGameSlug: gameSlug,
        initialMembers: [],
      }).pipe(Effect.orDie);

      return htmlResponse(html, 200);
    }

    return htmlResponse(
      styledShellPage({
        body: `<p>That planner route does not exist.</p>
        <div class="actions"><a class="btn btn-primary" href="/">Back to Game Picker</a></div>`,
        heading: "Page not found",
        title: "404 — Pokémon Team Planner",
      }),
      404
    );
  }
);

export const prerenderPaths = [
  "/",
  "/plan/sv",
  "/plan/rse",
  "/plan/rby",
] as const;

export default {
  fetch: (request: Request): Promise<Response> =>
    Effect.runPromise(handlePlannerRequest(request)),
};
