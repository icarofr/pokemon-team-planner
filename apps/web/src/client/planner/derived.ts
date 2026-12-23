import { analyzeTeamForGame, filterDexSections } from "@poketeam/core/domain";
import type {
  DexSectionValue,
  GameSummaryValue,
  TeamAnalysisValue,
  TeamMemberSpecValue,
} from "@poketeam/core/domain";

import { buildFiltersFromModel, compactMembersFromSlots } from "./model.js";
import type { PlannerModelValue } from "./model.js";

export interface FilteredDexResult {
  readonly sections: readonly DexSectionValue[];
  readonly shownCount: number;
}

const dexByModel = new WeakMap<PlannerModelValue, FilteredDexResult>();

const analysisBySlots = new WeakMap<
  readonly (TeamMemberSpecValue | null)[],
  Map<string, TeamAnalysisValue | undefined>
>();

export const selectFilteredDex = (
  allSections: readonly DexSectionValue[],
  game: GameSummaryValue,
  model: PlannerModelValue
): FilteredDexResult => {
  const cached = dexByModel.get(model);

  if (cached !== undefined) {
    return cached;
  }

  const sections = filterDexSections(
    allSections,
    game,
    buildFiltersFromModel(model)
  );

  let shownCount = 0;

  for (const section of sections) {
    shownCount += section.entries.length;
  }

  const computed: FilteredDexResult = { sections, shownCount };

  dexByModel.set(model, computed);

  return computed;
};

export const selectTeamAnalysis = (
  gameSlug: string,
  slots: readonly (TeamMemberSpecValue | null)[]
): TeamAnalysisValue | undefined => {
  let byGame = analysisBySlots.get(slots);

  if (byGame !== undefined && byGame.has(gameSlug)) {
    return byGame.get(gameSlug);
  }

  const result = analyzeTeamForGame(gameSlug, compactMembersFromSlots(slots));

  if (byGame === undefined) {
    byGame = new Map();
    analysisBySlots.set(slots, byGame);
  }

  byGame.set(gameSlug, result);

  return result;
};
