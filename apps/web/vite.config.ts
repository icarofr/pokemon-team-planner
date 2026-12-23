import { Buffer } from "node:buffer";

import tailwindcss from "@tailwindcss/vite";
import { Predicate, Schema } from "effect";
import { defineConfig } from "vite";

import { effectUiEntries, effectUiPlugin } from "./effect-ui.js";
import { websiteBuildPlugin } from "./website-build.js";

type FetchFn = (request: Request) => Promise<Response>;

const isBackendPath = (pathname: string) =>
  pathname === "/rpc" ||
  pathname.startsWith("/rpc/") ||
  pathname === "/openapi.json" ||
  pathname === "/__rat" ||
  pathname.startsWith("/__rat/") ||
  pathname.startsWith("/api/");

const isStaticAssetPath = (pathname: string) =>
  pathname.startsWith("/img/") ||
  pathname === "/favicon.ico" ||
  pathname.startsWith("/assets/") ||
  pathname.startsWith("/src/") ||
  pathname.startsWith("/@") ||
  pathname.startsWith("/node_modules/");

const FetchHandler = Schema.declare<FetchFn>((input): input is FetchFn =>
  Predicate.isFunction(input)
);

const DevBackendModule = Schema.Struct({ backend: FetchHandler });

const ServerEntryModule = Schema.Struct({
  default: Schema.Struct({ fetch: FetchHandler }),
});

export default defineConfig({
  appType: "mpa",
  build: {
    outDir: "dist/client",
    rolldownOptions: { external: [/^cloudflare:/u] },
  },
  optimizeDeps: {
    entries: Object.values(effectUiEntries),
    include: ["effect/ui", "effect/ui/html", "effect/ui/kit"],
  },
  plugins: [
    tailwindcss(),
    effectUiPlugin(),
    websiteBuildPlugin(),
    {
      configureServer: (server) => () => {
        server.middlewares.use((incoming, outgoing, next) => {
          const target = incoming.url ?? "/";

          if (isStaticAssetPath(target)) {
            next();

            return;
          }

          if (!target.startsWith("/") || target.startsWith("//")) {
            outgoing.writeHead(400).end();

            return;
          }

          const url = new URL(
            `http://${incoming.headers.host ?? "127.0.0.1:5173"}${target}`
          );

          // @effect-diagnostics-next-line asyncFunction:off -- Connect middleware and Vite's ssrLoadModule use Promises.
          const respond = async () => {
            try {
              const handler = isBackendPath(url.pathname)
                ? Schema.decodeUnknownSync(DevBackendModule)(
                    await server.ssrLoadModule("#backend")
                  ).backend
                : Schema.decodeUnknownSync(ServerEntryModule)(
                    await server.ssrLoadModule("/src/server/entry.server.ts")
                  ).default.fetch;

              const chunks: Uint8Array[] = [];

              for await (const chunk of incoming) {
                chunks.push(Schema.decodeUnknownSync(Schema.Uint8Array)(chunk));
              }

              const body = Uint8Array.from(Buffer.concat(chunks));
              const headers = new Headers();

              for (const [name, value] of Object.entries(incoming.headers)) {
                if (value !== undefined) {
                  headers.set(
                    name,
                    Array.isArray(value) ? value.join(", ") : value
                  );
                }
              }

              const options: RequestInit & { duplex: "half" } = {
                body:
                  incoming.method === "GET" || incoming.method === "HEAD"
                    ? null
                    : body,
                duplex: "half",
                headers,
                method: incoming.method ?? "GET",
              };

              const response = await handler(new Request(url, options));

              const isHtml =
                response.headers
                  .get("content-type")
                  ?.startsWith("text/html") === true &&
                incoming.method === "GET";

              const responseBody = isHtml
                ? await server.transformIndexHtml(target, await response.text())
                : new Uint8Array(await response.arrayBuffer());

              outgoing.writeHead(
                response.status,
                Object.fromEntries(response.headers)
              );
              outgoing.end(responseBody);
            } catch (error) {
              server.config.logger.error(String(error));
              outgoing.writeHead(500).end("Planner server error");
            }
          };

          void respond();
        });
      },
      name: "poketeam-ssr-dev",
    },
  ],
  resolve: { dedupe: ["effect"] },
});
