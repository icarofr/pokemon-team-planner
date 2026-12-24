import {
  analyzeTeamForGame,
  filterDexSections,
} from "@poketeam/core/planner-client";
import type {
  DexSectionValue,
  GameSummaryValue,
  TeamAnalysisValue,
  TeamMemberSpecValue,
} from "@poketeam/core/planner-client";

import { buildTeamFilters, compactMembersFromSlots } from "./model.js";
import type { PlannerFiltersValue, PlannerModelValue } from "./model.js";

export interface FilteredDexResult {
  readonly sections: readonly DexSectionValue[];
  readonly shownCount: number;
}

const dexByFilters = new WeakMap<
  PlannerFiltersValue,
  Map<string, FilteredDexResult>
>();

const analysisBySlots = new WeakMap<
  readonly (TeamMemberSpecValue | null)[],
  Map<string, TeamAnalysisValue | undefined>
>();

export const selectFilteredDex = (
  allSections: readonly DexSectionValue[],
  game: GameSummaryValue,
  model: PlannerModelValue
): FilteredDexResult => {
  let byGame = dexByFilters.get(model.filters);

  if (byGame !== undefined) {
    const cached = byGame.get(game.slug);

    if (cached !== undefined) {
      return cached;
    }
  }

  const sections = filterDexSections(
    allSections,
    game,
    buildTeamFilters(model.filters)
  );

  let shownCount = 0;

  for (const section of sections) {
    shownCount += section.entries.length;
  }

  const computed: FilteredDexResult = { sections, shownCount };

  if (byGame === undefined) {
    byGame = new Map();
    dexByFilters.set(model.filters, byGame);
  }

  byGame.set(game.slug, computed);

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
