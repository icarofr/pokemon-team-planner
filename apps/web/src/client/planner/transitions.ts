import type { TeamMemberSpecValue } from "@poketeam/core/domain";

import type { PlannerModelValue } from "./model.js";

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
  colors: [],
  dexVisibleLimits: {},
  evolutionStages: [],
  excludeTypes: [],
  experienceGroups: [],
  generations: [],
  hms: [],
  includeMiscForms: false,
  includeTypes: [],
  query: "",
  silhouettes: [],
  tags: [],
  versions: [],
} as const;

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
