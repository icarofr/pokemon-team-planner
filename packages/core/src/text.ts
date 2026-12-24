export const MAX_TEAM_SIZE = 6;

export const VERSION_UNIVERSAL_TAG = "both";

export const transferVersionTag = (gameSlug: string): string =>
  `transfer_${gameSlug}`;

export const normalizeSearchText = (value: string): string =>
  value
    .toLowerCase()
    .normalize("NFD")
    .replaceAll(/\p{Diacritic}/gu, "")
    .trim();
