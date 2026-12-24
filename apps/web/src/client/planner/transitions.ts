import type { TeamMemberSpecValue } from "@poketeam/core/planner-client";

import { FilterFacet } from "./message.js";
import type { FilterFacetValue } from "./message.js";
import { emptyPlannerFilters } from "./model.js";
import type { PlannerFiltersValue, PlannerModelValue } from "./model.js";
import { toggleInList } from "./slots.js";

export const INITIAL_PRIMARY_DEX_LIMIT = 40;

export const INITIAL_SECONDARY_DEX_LIMIT = 8;

export const DEX_EXPAND_STEP = 72;

export const initialSectionLimit = (sectionIndex: number): number =>
  sectionIndex === 0 ? INITIAL_PRIMARY_DEX_LIMIT : INITIAL_SECONDARY_DEX_LIMIT;

export const sectionLimitFor = (
  limits: Readonly<Record<string, number>>,
  slug: string,
  sectionIndex: number
): number => limits[slug] ?? initialSectionLimit(sectionIndex);

export const expandSectionLimits = (
  limits: Readonly<Record<string, number>>,
  slug: string,
  step: number
) => {
  const current = limits[slug] ?? INITIAL_PRIMARY_DEX_LIMIT;

  return {
    ...limits,
    [slug]: current + Math.max(1, step),
  };
};

export const resetFiltersPatch = {
  dexVisibleLimits: {},
  filters: emptyPlannerFilters,
} as const;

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
  model: PlannerModelValue,
  toast: string,
  undoable = false
) => ({
  toast,
  toastId: model.toastId + 1,
  toastUndoable: undoable,
});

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
