import { Predicate, Schema } from "effect";
import type { Plugin } from "vite";

export const effectUiEntries = {
  "game-picker-effect-ui": "src/client/game-picker/entry.ts",
  "planner-effect-ui": "src/client/planner/entry.ts",
} as const;

const manifestFile = ".vite/manifest.json";

const assetModule = "virtual:planner-effect-ui-assets";

const Manifest = Schema.Record(
  Schema.String,
  Schema.Struct({
    assets: Schema.optionalKey(Schema.Array(Schema.String)),
    css: Schema.optionalKey(Schema.Array(Schema.String)),
    file: Schema.String,
    imports: Schema.optionalKey(Schema.Array(Schema.String)),
    isEntry: Schema.optionalKey(Schema.Boolean),
  })
);

const decodeManifest = Schema.decodeUnknownSync(
  Schema.fromJsonString(Manifest)
);

const manifestAssets = (
  manifest: typeof Manifest.Type,
  entry: string,
  base: string,
  bundleFonts: readonly string[]
) => {
  const input = manifest[entry];

  if (input?.isEntry !== true) {
    throw new Error(
      `Missing Effect UI client entry for ${entry}. Fix: check effectUiEntries in apps/web/effect-ui.ts.`
    );
  }

  const visited = new Set([entry]);
  const modulePreloads = new Set<string>();
  const stylesheets = new Set(input.css);

  const visit = (imports: readonly string[]) => {
    for (const key of imports) {
      if (visited.has(key)) {
        continue;
      }

      const chunk = manifest[key];

      if (chunk === undefined) {
        continue;
      }

      visited.add(key);
      modulePreloads.add(chunk.file);

      for (const href of chunk.css ?? []) {
        stylesheets.add(href);
      }

      visit(chunk.imports ?? []);
    }
  };

  visit(input.imports ?? []);

  const assetUrl = (file: string) => `${base}${file}`;

  return {
    entryScript: assetUrl(input.file),
    fontPreloads: bundleFonts.map(assetUrl),
    modulePreloads: [...modulePreloads].map(assetUrl),
    stylesheets: [...stylesheets].map(assetUrl),
  };
};

export const effectUiPlugin = (): Plugin => {
  let builtAssets:
    | Record<string, ReturnType<typeof manifestAssets>>
    | undefined;

  return {
    config: () => ({
      environments: {
        client: {
          build: {
            manifest: manifestFile,
            rolldownOptions: {
              input: Object.fromEntries(
                Object.entries(effectUiEntries).map(([name, path]) => [
                  name,
                  new URL(path, import.meta.url).pathname,
                ])
              ),
            },
          },
        },
      },
    }),
    generateBundle: {
      handler(_options, bundle) {
        if (this.environment.name !== "client") {
          return;
        }

        const asset = bundle[manifestFile];

        if (asset?.type !== "asset") {
          return;
        }

        const { base } = this.environment.config;

        const rawSource = Predicate.isString(asset.source)
          ? asset.source
          : new TextDecoder().decode(asset.source);

        const manifest = decodeManifest(rawSource);

        const bundleFonts = Object.keys(bundle)
          .filter((file) => file.endsWith(".woff2"))
          .toSorted();

        builtAssets = Object.fromEntries(
          Object.entries(effectUiEntries).map(([name, path]) => [
            name,
            manifestAssets(manifest, path, base, bundleFonts),
          ])
        );

        delete bundle[".vite/manifest.json"];
      },
      order: "post",
    },
    load(id) {
      if (id !== `\0${assetModule}`) {
        return null;
      }

      const devFallback = Object.fromEntries(
        Object.entries(effectUiEntries).map(([name, path]) => [
          name,
          {
            entryScript: `/${path}`,
            fontPreloads: [],
            modulePreloads: [],
            stylesheets: [],
          },
        ])
      );

      const assets =
        this.environment.config.command === "serve"
          ? devFallback
          : (builtAssets ?? devFallback);

      return `export default ${JSON.stringify(assets)}`;
    },
    name: "planner-effect-ui",
    resolveId(id) {
      return id === assetModule ? `\0${id}` : undefined;
    },
    sharedDuringBuild: true,
  };
};
