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

export const railThemeForGame = (gameSlug: string | null): GameRailTheme =>
  gameSlug === null ? "crimson" : (GAME_RAIL_THEMES.get(gameSlug) ?? "crimson");
