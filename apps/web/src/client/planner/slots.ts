import {
  encodeTeamHash,
  getFixedTeraType,
  getPokemonForGame,
} from "@poketeam/core/domain";
import type {
  PokemonTypeNameValue,
  TeamMemberSpecValue,
} from "@poketeam/core/domain";

import {
  compactMembersFromSlots,
  DragSource,
  PlannerPageMode,
} from "./model.js";
import type { PlannerModelValue } from "./model.js";

export const toggleInList = <A>(list: readonly A[], item: A): readonly A[] =>
  list.includes(item)
    ? list.filter((entry) => entry !== item)
    : [...list, item];

export const activeGameSlug = (model: PlannerModelValue): string | null =>
  PlannerPageMode.match(model.mode, {
    GamePicker: () => null,
    TeamPlanner: ({ gameSlug }) => gameSlug,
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

export const sharePathFor = (
  gameSlug: string,
  slots: readonly (TeamMemberSpecValue | null)[]
): string => {
  const members = compactMembersFromSlots(slots);
  const hash = encodeTeamHash(gameSlug, members);

  return `/plan/${gameSlug}${hash}`;
};

export const assignDexToSlot = (
  model: PlannerModelValue,
  slug: string,
  targetSlotIndex?: number
): readonly (TeamMemberSpecValue | null)[] => {
  const gameSlug = activeGameSlug(model);

  if (gameSlug === null) {
    return model.slots;
  }

  const card = getPokemonForGame(gameSlug, slug);

  if (card === undefined) {
    return model.slots;
  }

  const existingIndex = model.slots.findIndex((slot) => slot?.slug === slug);

  if (existingIndex !== -1) {
    if (targetSlotIndex === undefined || targetSlotIndex === existingIndex) {
      return model.slots;
    }

    const next = [...model.slots];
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
    targetSlotIndex < 6
  ) {
    const next = [...model.slots];

    next[targetSlotIndex] = newMember;

    return next;
  }

  const firstEmpty = model.slots.indexOf(null);

  if (firstEmpty !== -1) {
    const next = [...model.slots];

    next[firstEmpty] = newMember;

    return next;
  }

  return [...model.slots.slice(1), newMember];
};

export const swapSlots = (
  slots: readonly (TeamMemberSpecValue | null)[],
  fromIndex: number,
  toIndex: number
): readonly (TeamMemberSpecValue | null)[] => {
  if (
    fromIndex < 0 ||
    fromIndex >= 6 ||
    toIndex < 0 ||
    toIndex >= 6 ||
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

export const resolveDraggedSlug = (model: PlannerModelValue): string | null =>
  DragSource.match(model.dragSource, {
    DexCard: ({ slug }) => slug,
    None: () => null,
    TeamSlot: ({ slotIndex }) => model.slots[slotIndex]?.slug ?? null,
  });
