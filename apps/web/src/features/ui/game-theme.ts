export type GameRailTheme =
  | "crimson"
  | "emerald"
  | "sapphire"
  | "sinnoh"
  | "johto"
  | "unova"
  | "kalos"
  | "alola"
  | "galar"
  | "hisui"
  | "home";

export interface LogoDimensions {
  readonly height: number;
  readonly width: number;
}

const GAME_RAIL_THEMES = new Map<string, GameRailTheme>([
  ["arceus", "hisui"],
  ["b2w2", "unova"],
  ["bdsp", "sinnoh"],
  ["bw", "unova"],
  ["champions", "home"],
  ["colo", "sinnoh"],
  ["dppt", "sinnoh"],
  ["frlg", "crimson"],
  ["gsc", "johto"],
  ["hgss", "johto"],
  ["home", "home"],
  ["lgpe", "johto"],
  ["lza", "kalos"],
  ["oras", "sapphire"],
  ["rby", "crimson"],
  ["rse", "emerald"],
  ["sm", "alola"],
  ["sv", "crimson"],
  ["swsh", "galar"],
  ["usum", "alola"],
  ["xd", "unova"],
  ["xy", "kalos"],
]);

const GAME_LOGO_DIMENSIONS = new Map<string, LogoDimensions>([
  ["arceus", { height: 80, width: 120 }],
  ["b2w2", { height: 54, width: 192 }],
  ["bdsp", { height: 56, width: 176 }],
  ["bw", { height: 60, width: 200 }],
  ["champions", { height: 80, width: 160 }],
  ["colo", { height: 66, width: 152 }],
  ["dppt", { height: 40, width: 208 }],
  ["frlg", { height: 52, width: 184 }],
  ["gsc", { height: 80, width: 90 }],
  ["hgss", { height: 60, width: 224 }],
  ["home", { height: 80, width: 112 }],
  ["lgpe", { height: 56, width: 224 }],
  ["lza", { height: 72, width: 152 }],
  ["oras", { height: 64, width: 208 }],
  ["rby", { height: 30, width: 168 }],
  ["rse", { height: 40, width: 208 }],
  ["sm", { height: 56, width: 224 }],
  ["sv", { height: 64, width: 224 }],
  ["swsh", { height: 80, width: 160 }],
  ["usum", { height: 56, width: 224 }],
  ["xd", { height: 70, width: 160 }],
  ["xy", { height: 48, width: 224 }],
]);

const DEFAULT_LOGO_DIMENSIONS: LogoDimensions = { height: 64, width: 200 };

export const railThemeForGame = (gameSlug: string | null): GameRailTheme =>
  gameSlug === null ? "crimson" : (GAME_RAIL_THEMES.get(gameSlug) ?? "crimson");

export const gameLogoDimensions = (gameSlug: string): LogoDimensions =>
  GAME_LOGO_DIMENSIONS.get(gameSlug) ?? DEFAULT_LOGO_DIMENSIONS;
