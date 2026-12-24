import { NodeServices } from "@effect/platform-node";
import { PlannerConfig } from "@poketeam/core/config";
import { Effect, FileSystem, Layer, Path, Predicate, Schema } from "effect";
import type { BuildEnvironment, Plugin, UserConfig, ViteBuilder } from "vite";

import { normalizePublicOrigin } from "./src/server/routes.js";

const WorkerEntry = Schema.Struct({
  default: Schema.Struct({
    fetch: Schema.declare<(request: Request) => Promise<Response>>(
      (input): input is (request: Request) => Promise<Response> =>
        Predicate.isFunction(input)
    ),
  }),
  prerenderPaths: Schema.Array(Schema.String),
});

class WebsitePrerenderError extends Schema.TaggedError<
  WebsitePrerenderError,
  { readonly brand: unique symbol }
>()("WebsitePrerenderError", {
  reason: Schema.String,
  route: Schema.optionalKey(Schema.String),
  step: Schema.String,
}) {}

const requireEnvironment = (
  builder: ViteBuilder,
  name: string
): BuildEnvironment => {
  const found = builder.environments[name];

  if (found === undefined) {
    throw new Error(`Website build requires Vite's ${name} environment`);
  }

  return found;
};

const routeRelativeDir = (route: string): string => {
  const trimmed = route.replace(/^\/+/u, "").replace(/\/+$/u, "");

  return trimmed;
};

const writePage = Effect.fn("website.writePage")(function* writePage(
  clientDirectory: string,
  route: string,
  html: string
) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const relative = routeRelativeDir(route);

  const directory =
    relative.length === 0
      ? clientDirectory
      : path.resolve(clientDirectory, relative);

  yield* fs.makeDirectory(directory, { recursive: true });

  return yield* fs.writeFileString(path.join(directory, "index.html"), html);
});

const prerenderRoutes = Effect.fn("website.prerender")(
  function* prerenderRoutes(clientDirectory: string, entryFile: string) {
    const fs = yield* FileSystem.FileSystem;
    const path = yield* Path.Path;
    const config = yield* PlannerConfig;
    const prerenderOrigin = normalizePublicOrigin(config.publicOrigin);
    const url = yield* path.toFileUrl(entryFile);

    const worker = yield* Effect.tryPromise({
      catch: (cause) =>
        new WebsitePrerenderError({
          reason: String(cause),
          step: "import",
        }),
      try: () => import(url.href),
    }).pipe(Effect.flatMap(Schema.decodeUnknownEffect(WorkerEntry)));

    yield* Effect.forEach(
      worker.prerenderPaths,
      Effect.fn("website.prerenderRoute")(function* prerenderRoute(route) {
        const request = new Request(new URL(route, prerenderOrigin));

        const response = yield* Effect.tryPromise({
          catch: (cause) =>
            new WebsitePrerenderError({
              reason: String(cause),
              route,
              step: "fetch",
            }),
          try: () => worker.default.fetch(request),
        });

        if (
          !response.ok ||
          !(response.headers.get("content-type") ?? "").startsWith("text/html")
        ) {
          return yield* new WebsitePrerenderError({
            reason: `Expected 200 text/html, got ${String(response.status)}`,
            route,
            step: "validate",
          });
        }

        const html = yield* Effect.tryPromise({
          catch: (cause) =>
            new WebsitePrerenderError({
              reason: String(cause),
              route,
              step: "read",
            }),
          try: () => response.text(),
        });

        return yield* writePage(clientDirectory, route, html);
      }),
      { concurrency: 16, discard: true }
    );

    const notFoundResponse = yield* Effect.tryPromise({
      catch: (cause) =>
        new WebsitePrerenderError({
          reason: String(cause),
          route: "/__not_found__",
          step: "fetch-404",
        }),
      try: () =>
        worker.default.fetch(
          new Request(new URL("/__not_found__", prerenderOrigin))
        ),
    });

    const notFoundHtml = yield* Effect.tryPromise({
      catch: (cause) =>
        new WebsitePrerenderError({
          reason: String(cause),
          route: "/__not_found__",
          step: "read-404",
        }),
      try: () => notFoundResponse.text(),
    });

    yield* fs.writeFileString(
      path.join(clientDirectory, "404.html"),
      notFoundHtml
    );

    const robotsTxt = `User-agent: *\nAllow: /\nSitemap: ${prerenderOrigin}/sitemap.xml\n`;

    yield* fs.writeFileString(
      path.join(clientDirectory, "robots.txt"),
      robotsTxt
    );

    const sitemapEntries: string[] = [];

    for (const route of worker.prerenderPaths) {
      if (route !== "/docs") {
        sitemapEntries.push(
          `  <url><loc>${prerenderOrigin}${route}</loc></url>`
        );
      }
    }

    const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapEntries.join("\n")}\n</urlset>\n`;

    yield* fs.writeFileString(
      path.join(clientDirectory, "sitemap.xml"),
      sitemapXml
    );
  }
);

export const websiteBuildPlugin = (): Plugin => {
  const entryRef = { fileName: "" };

  return {
    apply: "build",
    buildApp: {
      handler: (builder) => {
        if (entryRef.fileName.length === 0) {
          throw new Error("Website prerender requires the built fetch entry");
        }

        const client = requireEnvironment(builder, "client");
        const ssr = requireEnvironment(builder, "ssr");

        return Effect.runPromise(
          Effect.gen(function* runPrerender() {
            const path = yield* Path.Path;

            yield* prerenderRoutes(
              path.resolve(client.config.root, client.config.build.outDir),
              path.resolve(
                ssr.config.root,
                ssr.config.build.outDir,
                entryRef.fileName
              )
            );
          }).pipe(
            Effect.provide(Layer.merge(PlannerConfig.layer, NodeServices.layer))
          )
        );
      },
      order: "post",
    },
    config: (config) => {
      const clientOutDir = config.build?.outDir ?? "dist/client";

      const ssrOutDir =
        clientOutDir === "dist/client"
          ? "dist/server"
          : `${clientOutDir}/server`;

      const environments = {
        client: { build: { outDir: clientOutDir } },
        ssr: {
          build: {
            copyPublicDir: false,
            outDir: ssrOutDir,
            rolldownOptions: {
              external: [/^node:/u],
              input: {
                fetch: new URL("src/server/entry.server.ts", import.meta.url)
                  .pathname,
                "node-server": new URL(
                  "src/server/node-server.ts",
                  import.meta.url
                ).pathname,
              },
            },
            ssr: true,
          },
          resolve: { noExternal: true },
        },
      } satisfies NonNullable<UserConfig["environments"]>;

      if (config.builder?.buildApp !== undefined) {
        return { environments };
      }

      return {
        builder: {
          // @effect-diagnostics-next-line asyncFunction:off -- Vite builds client manifest before SSR prerender.
          buildApp: async (builder: ViteBuilder) => {
            await builder.build(requireEnvironment(builder, "client"));
            await builder.build(requireEnvironment(builder, "ssr"));
          },
        },
        environments,
      };
    },
    generateBundle(_options, bundle) {
      if (this.environment.name !== "ssr") {
        return;
      }

      const fetchChunk = Object.values(bundle).find(
        (asset) =>
          asset.type === "chunk" && asset.isEntry && asset.name === "fetch"
      );

      if (fetchChunk !== undefined) {
        entryRef.fileName = fetchChunk.fileName;
      }
    },
    name: "poketeam-website-build",
    sharedDuringBuild: true,
  };
};
