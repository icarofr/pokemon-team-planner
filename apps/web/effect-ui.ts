import { extractGameDataSlice, listAllGames } from "@poketeam/core/domain";
import { Predicate, Schema } from "effect";
import type { Plugin } from "vite";

export const effectUiEntries = {
  "app-effect-ui": "src/client/app/entry.ts",
} as const;

const manifestFile = ".vite/manifest.json";

const assetModule = "virtual:planner-effect-ui-assets";

const dexIndexModule = "virtual:poketeam-dex-index";

const dexModulePrefix = "virtual:poketeam-dex/";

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

const collectDexModules = (manifest: typeof Manifest.Type, base: string) => {
  const entries: (readonly [string, string])[] = [];

  for (const [key, entry] of Object.entries(manifest)) {
    const normalized = key.startsWith("\0") ? key.slice(1) : key;

    if (normalized.startsWith(dexModulePrefix)) {
      const slug = normalized.slice(dexModulePrefix.length);

      entries.push([slug, `${base}${entry.file}`]);
    }
  }

  return Object.fromEntries(entries);
};

const manifestAssets = (
  manifest: typeof Manifest.Type,
  entry: string,
  base: string,
  bundleFonts: readonly string[],
  dexModules: Readonly<Record<string, string>>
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
    dexModules,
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
              output: {
                codeSplitting: {
                  groups: [
                    {
                      name: "effect-vendor",
                      test: /node_modules\/(?:effect|@effect)\//u,
                    },
                  ],
                },
              },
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

        const dexModules = collectDexModules(manifest, base);

        builtAssets = Object.fromEntries(
          Object.entries(effectUiEntries).map(([name, path]) => [
            name,
            manifestAssets(
              manifest,
              path,
              base,
              bundleFonts,
              name === "app-effect-ui" ? dexModules : {}
            ),
          ])
        );

        delete bundle[".vite/manifest.json"];
      },
      order: "post",
    },
    load(id) {
      if (id === `\0${dexIndexModule}`) {
        const entries = listAllGames()
          .map(
            (game) =>
              `  ${JSON.stringify(game.slug)}: () => import(${JSON.stringify(`${dexModulePrefix}${game.slug}`)})`
          )
          .join(",\n");

        return `export default {\n${entries}\n};\n`;
      }

      if (id.startsWith(`\0${dexModulePrefix}`)) {
        const slug = id.slice(dexModulePrefix.length + 1);
        const slice = extractGameDataSlice(slug);

        if (slice === undefined) {
          throw new Error(`Unknown Pokédex virtual slice: ${slug}`);
        }

        return `export default ${JSON.stringify(slice)};`;
      }

      if (id !== `\0${assetModule}`) {
        return null;
      }

      const devFallback = Object.fromEntries(
        Object.entries(effectUiEntries).map(([name, path]) => [
          name,
          {
            dexModules: {},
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
      if (
        id === assetModule ||
        id === dexIndexModule ||
        id.startsWith(dexModulePrefix)
      ) {
        return `\0${id}`;
      }

      return null;
    },
    sharedDuringBuild: true,
  };
};
