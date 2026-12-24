declare module "*.css";

declare module "virtual:planner-effect-ui-assets" {
  export interface EffectUiEntryAssets {
    readonly dexModules: Readonly<Record<string, string>>;
    readonly entryScript: string;
    readonly fontPreloads: readonly string[];
    readonly modulePreloads: readonly string[];
    readonly stylesheets: readonly string[];
  }

  const assets: Readonly<Record<string, EffectUiEntryAssets>>;

  export default assets;
}

declare module "virtual:poketeam-dex-index" {
  import type { GameDataSliceValue } from "@poketeam/core/planner-client";

  export interface DexSliceModule {
    readonly default: GameDataSliceValue;
  }

  const loaders: Readonly<Record<string, () => Promise<DexSliceModule>>>;

  export default loaders;
}

declare module "virtual:poketeam-dex/*" {
  import type { GameDataSliceValue } from "@poketeam/core/planner-client";

  const slice: GameDataSliceValue;

  export default slice;
}
