import { getDexSectionsForGame, getGameSummary } from "./catalog-compiler.js";
import { filterDexSections } from "./filter.js";
import type {
  PokemonCardValue,
  TeamFiltersValue,
  TeamMemberSpecValue,
} from "./schema.js";
import { MAX_TEAM_SIZE } from "./text.js";

const LCG_MODULUS = 2_147_483_647;

const nextSeed = (state: number): number =>
  (Math.abs(Math.trunc(state)) * 48_271) % LCG_MODULUS;

export const pickRandomTeam = (options: {
  readonly count?: number | undefined;
  readonly filters?: TeamFiltersValue | undefined;
  readonly gameSlug: string;
  readonly preferTypeDiversity?: boolean | undefined;
  readonly seed: number;
}): readonly TeamMemberSpecValue[] => {
  const game = getGameSummary(options.gameSlug);
  const sections = getDexSectionsForGame(options.gameSlug);

  if (game === undefined || sections === undefined) {
    return [];
  }

  const filtered = filterDexSections(sections, game, options.filters ?? {});
  const seen = new Set<string>();
  const pool: PokemonCardValue[] = [];

  for (const section of filtered) {
    for (const card of section.entries) {
      if (!seen.has(card.slug)) {
        seen.add(card.slug);
        pool.push(card);
      }
    }
  }

  const targetCount = Math.max(
    0,
    Math.min(MAX_TEAM_SIZE, options.count ?? MAX_TEAM_SIZE, pool.length)
  );

  const selected: TeamMemberSpecValue[] = [];
  const usedTypes = new Set<string>();
  const remaining = [...pool];
  let rngState = Math.max(1, Math.abs(Math.trunc(options.seed)) % LCG_MODULUS);

  while (selected.length < targetCount && remaining.length > 0) {
    const candidates =
      options.preferTypeDiversity === true
        ? remaining.filter(
            (card) => !card.types.some((typeName) => usedTypes.has(typeName))
          )
        : remaining;

    const activePool = candidates.length > 0 ? candidates : remaining;

    rngState = nextSeed(rngState);
    const pickedIndex = rngState % activePool.length;
    const picked = activePool[pickedIndex];

    if (picked === undefined) {
      break;
    }

    selected.push({ slug: picked.slug });

    for (const typeName of picked.types) {
      usedTypes.add(typeName);
    }

    const poolIndex = remaining.findIndex((item) => item.slug === picked.slug);

    if (poolIndex !== -1) {
      remaining.splice(poolIndex, 1);
    }
  }

  return selected;
};
