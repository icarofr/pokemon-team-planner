import {
  analyzeTeamForGame,
  encodeTeamHash,
  filterDexSections,
  formatSpritePath,
  getDexSectionsForGame,
  getFixedTeraType,
  getPokemonForGame,
  MAX_TEAM_SIZE,
} from "@poketeam/core/planner-client";
import type {
  DexSectionValue,
  GameSummaryValue,
  PokemonCardValue,
  PokemonTypeNameValue,
  TeamAnalysisValue,
  TeamMemberSpecValue,
} from "@poketeam/core/planner-client";

import { FilterFacet } from "./message.js";
import type { FilterFacetValue } from "./message.js";
import {
  buildTeamFilters,
  compactMembersFromSlots,
  DragSource,
  emptyPlannerFilters,
} from "./model.js";
import type {
  DragSourceValue,
  PlannerFiltersValue,
  PlannerModelValue,
} from "./model.js";

export const INITIAL_PRIMARY_DEX_LIMIT = 40;

export const INITIAL_SECONDARY_DEX_LIMIT = 8;

export const DEX_EXPAND_STEP = 72;

export const clearDragPatch = {
  dragSource: DragSource.None(),
  hoverDropSlot: null,
  hoverTrash: false,
} as const;

export const resetFiltersPatch = {
  dexVisibleLimits: {},
  filters: emptyPlannerFilters,
} as const;

export const initialSectionLimit = (sectionIndex: number): number =>
  sectionIndex === 0 ? INITIAL_PRIMARY_DEX_LIMIT : INITIAL_SECONDARY_DEX_LIMIT;

export const sectionLimitFor = (
  limits: Readonly<Record<string, number>>,
  slug: string,
  sectionIndex: number
): number => limits[slug] ?? initialSectionLimit(sectionIndex);

export const expandSectionLimits = (
  limits: Readonly<Record<string, number>>,
  gameSlug: string,
  slug: string,
  step: number
) => {
  const sections = getDexSectionsForGame(gameSlug);

  const sectionIndex =
    sections === undefined
      ? 0
      : Math.max(
          0,
          sections.findIndex((section) => section.slug === slug)
        );

  const current = sectionLimitFor(limits, slug, sectionIndex);

  return {
    ...limits,
    [slug]: current + Math.max(1, step),
  };
};

export const toggleInList = <A>(list: readonly A[], item: A): readonly A[] =>
  list.includes(item)
    ? list.filter((entry) => entry !== item)
    : [...list, item];

export const toggleFilterFacet = (
  filters: PlannerFiltersValue,
  facet: FilterFacetValue
): PlannerFiltersValue =>
  FilterFacet.match(facet, {
    Color: ({ color }) => ({
      ...filters,
      colors: toggleInList(filters.colors, color),
    }),
    Evolution: ({ stage }) => ({
      ...filters,
      evolutionStages: toggleInList(filters.evolutionStages, stage),
    }),
    ExcludeType: ({ typeName }) => ({
      ...filters,
      excludeTypes: toggleInList(filters.excludeTypes, typeName),
    }),
    Experience: ({ group }) => ({
      ...filters,
      experienceGroups: toggleInList(filters.experienceGroups, group),
    }),
    Generation: ({ generation }) => ({
      ...filters,
      generations: toggleInList(filters.generations, generation),
    }),
    Hm: ({ hm }) => ({
      ...filters,
      hms: toggleInList(filters.hms, hm),
    }),
    IncludeType: ({ typeName }) => ({
      ...filters,
      includeTypes: toggleInList(filters.includeTypes, typeName),
    }),
    MiscForms: () => ({
      ...filters,
      includeMiscForms: !filters.includeMiscForms,
    }),
    Silhouette: ({ silhouette }) => ({
      ...filters,
      silhouettes: toggleInList(filters.silhouettes, silhouette),
    }),
    Tag: ({ tag }) => ({
      ...filters,
      tags: toggleInList(filters.tags, tag),
    }),
    Version: ({ version }) => ({
      ...filters,
      versions: toggleInList(filters.versions, version),
    }),
  });

export const toastPatch = (
  currentToastId: number,
  toast: string,
  undoable = false
) => ({
  toast,
  toastId: currentToastId + 1,
  toastUndoable: undoable,
});

export const rebuildMember = (options: {
  readonly female?: boolean | undefined;
  readonly shiny?: boolean | undefined;
  readonly slug: string;
  readonly teraType?: PokemonTypeNameValue | undefined;
}): TeamMemberSpecValue => {
  let member: TeamMemberSpecValue = { slug: options.slug };

  if (options.female === true) {
    member = { ...member, female: true };
  }

  if (options.shiny === true) {
    member = { ...member, shiny: true };
  }

  if (options.teraType !== undefined) {
    member = { ...member, teraType: options.teraType };
  }

  return member;
};

export const memberSpritePath = (
  card: PokemonCardValue,
  member: TeamMemberSpecValue
): string =>
  formatSpritePath({
    baseId: card.baseId,
    female: member.female,
    formId: card.formId,
    genders: card.genders,
    gmax: card.isGigantamaxVariant,
    shiny: member.shiny,
  });

export const sharePathFor = (
  gameSlug: string,
  slots: readonly (TeamMemberSpecValue | null)[]
): string => {
  const members = compactMembersFromSlots(slots);
  const hash = encodeTeamHash(gameSlug, members);

  return `/plan/${gameSlug}${hash}`;
};

export const parseSlotDragIndex = (
  raw: string | undefined
): number | undefined =>
  raw !== undefined && /^\d+$/u.test(raw) ? Math.trunc(Number(raw)) : undefined;

export const assignDexToSlot = (
  gameSlug: string,
  slots: readonly (TeamMemberSpecValue | null)[],
  slug: string,
  targetSlotIndex?: number
): readonly (TeamMemberSpecValue | null)[] => {
  const card = getPokemonForGame(gameSlug, slug);

  if (card === undefined) {
    return slots;
  }

  const existingIndex = slots.findIndex((slot) => slot?.slug === slug);

  if (existingIndex !== -1) {
    if (targetSlotIndex === undefined || targetSlotIndex === existingIndex) {
      return slots;
    }

    const next = [...slots];
    const moved = next[existingIndex] ?? null;
    const displaced = next[targetSlotIndex] ?? null;

    next[targetSlotIndex] = moved;
    next[existingIndex] = displaced;

    return next;
  }

  const newMember = rebuildMember({
    slug,
    teraType: getFixedTeraType(slug),
  });

  if (
    targetSlotIndex !== undefined &&
    targetSlotIndex >= 0 &&
    targetSlotIndex < MAX_TEAM_SIZE
  ) {
    const next = [...slots];

    next[targetSlotIndex] = newMember;

    return next;
  }

  const firstEmpty = slots.indexOf(null);

  if (firstEmpty !== -1) {
    const next = [...slots];

    next[firstEmpty] = newMember;

    return next;
  }

  return [...slots.slice(1), newMember];
};

export const swapSlots = (
  slots: readonly (TeamMemberSpecValue | null)[],
  fromIndex: number,
  toIndex: number
): readonly (TeamMemberSpecValue | null)[] => {
  if (
    fromIndex < 0 ||
    fromIndex >= MAX_TEAM_SIZE ||
    toIndex < 0 ||
    toIndex >= MAX_TEAM_SIZE ||
    fromIndex === toIndex
  ) {
    return slots;
  }

  const next = [...slots];
  const source = next[fromIndex] ?? null;
  const target = next[toIndex] ?? null;

  next[toIndex] = source;
  next[fromIndex] = target;

  return next;
};

export const updateSlotAt = (
  slots: readonly (TeamMemberSpecValue | null)[],
  slotIndex: number,
  transform: (member: TeamMemberSpecValue) => TeamMemberSpecValue
): readonly (TeamMemberSpecValue | null)[] =>
  slots.map((slot, index) => {
    if (index !== slotIndex || slot === null) {
      return slot;
    }

    return transform(slot);
  });

export const clearSlotAt = (
  slots: readonly (TeamMemberSpecValue | null)[],
  slotIndex: number
): readonly (TeamMemberSpecValue | null)[] =>
  slots.map((slot, index) => (index === slotIndex ? null : slot));

export const resolveDraggedSlug = (
  dragSource: DragSourceValue,
  slots: readonly (TeamMemberSpecValue | null)[]
): string | null =>
  DragSource.match(dragSource, {
    DexCard: ({ slug }) => slug,
    None: () => null,
    TeamSlot: ({ slotIndex }) => slots[slotIndex]?.slug ?? null,
  });

export const commitSlotsPatch = (
  model: PlannerModelValue,
  nextSlots: readonly (TeamMemberSpecValue | null)[],
  extra?: Partial<PlannerModelValue>
) => ({
  ...clearDragPatch,
  openTeraSlot: null,
  previousSlots: model.slots,
  slots: nextSlots,
  ...extra,
});

export const sanitizeModelForRestore = (
  model: PlannerModelValue
): PlannerModelValue => ({
  ...model,
  ...clearDragPatch,
  openTeraSlot: null,
  savingTeam: false,
  toast: null,
  toastUndoable: false,
  vaultOpen: false,
});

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
  filters: PlannerFiltersValue
): FilteredDexResult => {
  let byGame = dexByFilters.get(filters);

  if (byGame !== undefined) {
    const cached = byGame.get(game.slug);

    if (cached !== undefined) {
      return cached;
    }
  }

  const sections = filterDexSections(
    allSections,
    game,
    buildTeamFilters(filters)
  );

  let shownCount = 0;

  for (const section of sections) {
    shownCount += section.entries.length;
  }

  const computed: FilteredDexResult = { sections, shownCount };

  if (byGame === undefined) {
    byGame = new Map();
    dexByFilters.set(filters, byGame);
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
