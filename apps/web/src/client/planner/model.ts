import {
  EvolutionStage,
  ExperienceGroup,
  PokemonColor,
  PokemonTagFilter,
  PokemonTypeName,
  SavedTeam,
  TeamMemberSpec,
} from "@poketeam/core/planner-client";
import type { TeamFiltersValue } from "@poketeam/core/planner-client";
import { Schema } from "effect";
import { UiSchema } from "effect/ui";

import { effectUiHandoff } from "../handoff.js";

export const DragSource = UiSchema.TaggedEnum({
  DexCard: { slug: Schema.NonEmptyString },
  None: {},
  TeamSlot: { slotIndex: Schema.Int },
});

export type DragSourceValue = typeof DragSource.Type;

export const VaultState = UiSchema.TaggedEnum({
  Failed: { message: Schema.String },
  Idle: {},
  Loaded: { teams: Schema.Array(SavedTeam) },
  Loading: {},
});

export type VaultStateValue = typeof VaultState.Type;

export const PlannerFilters = Schema.Struct({
  colors: Schema.Array(PokemonColor),
  evolutionStages: Schema.Array(EvolutionStage),
  excludeTypes: Schema.Array(PokemonTypeName),
  experienceGroups: Schema.Array(ExperienceGroup),
  generations: Schema.Array(Schema.Int),
  hms: Schema.Array(Schema.String),
  includeMiscForms: Schema.Boolean,
  includeTypes: Schema.Array(PokemonTypeName),
  query: Schema.String,
  silhouettes: Schema.Array(Schema.Int),
  tags: Schema.Array(PokemonTagFilter),
  versions: Schema.Array(Schema.String),
});

export type PlannerFiltersValue = typeof PlannerFilters.Type;

export const emptyPlannerFilters: PlannerFiltersValue = {
  colors: [],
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
};

export const PlannerProps = Schema.Struct({
  gameSlug: Schema.NonEmptyString,
  initialMembers: Schema.Array(TeamMemberSpec),
});

export type PlannerPropsValue = typeof PlannerProps.Type;

export const PlannerModel = Schema.Struct({
  analysisOpen: Schema.Boolean,
  dexVisibleLimits: Schema.Record(Schema.String, Schema.Int),
  dragSource: DragSource,
  filters: PlannerFilters,
  filtersOpen: Schema.Boolean,
  gameSlug: Schema.NonEmptyString,
  highlightedSlug: Schema.NullOr(Schema.String),
  hoverDropSlot: Schema.NullOr(Schema.Int),
  hoverTrash: Schema.Boolean,
  openTeraSlot: Schema.NullOr(Schema.Int),
  preferTypeDiversity: Schema.Boolean,
  previousSlots: Schema.NullOr(Schema.Array(Schema.NullOr(TeamMemberSpec))),
  saveNotes: Schema.String,
  saveTitle: Schema.String,
  savingTeam: Schema.Boolean,
  slots: Schema.Array(Schema.NullOr(TeamMemberSpec)),
  toast: Schema.NullOr(Schema.String),
  toastId: Schema.Int,
  toastUndoable: Schema.Boolean,
  togglesVisible: Schema.Boolean,
  vaultOpen: Schema.Boolean,
  vaultState: VaultState,
});

export type PlannerModelValue = typeof PlannerModel.Type;

export const plannerRootId = "poketeam-effect-ui";

export const plannerHandoffId = "poketeam-effect-ui-handoff";

export const PlannerHandoff = effectUiHandoff(PlannerProps);

export const emptySlots = (): readonly (
  | typeof TeamMemberSpec.Type
  | null
)[] => [null, null, null, null, null, null];

export const fillSlotsFromMembers = (
  members: readonly (typeof TeamMemberSpec.Type)[]
): readonly (typeof TeamMemberSpec.Type | null)[] => {
  const slots: (typeof TeamMemberSpec.Type | null)[] = [
    null,
    null,
    null,
    null,
    null,
    null,
  ];

  for (let index = 0; index < Math.min(6, members.length); index += 1) {
    slots[index] = members[index] ?? null;
  }

  return slots;
};

export const compactMembersFromSlots = (
  slots: readonly (typeof TeamMemberSpec.Type | null)[]
): readonly (typeof TeamMemberSpec.Type)[] => {
  const members: (typeof TeamMemberSpec.Type)[] = [];

  for (const slot of slots) {
    if (slot !== null) {
      members.push(slot);
    }
  }

  return members;
};

export const initialPlannerModel = (
  props: PlannerPropsValue
): PlannerModelValue => ({
  analysisOpen: true,
  dexVisibleLimits: {},
  dragSource: DragSource.None(),
  filters: emptyPlannerFilters,
  filtersOpen: false,
  gameSlug: props.gameSlug,
  highlightedSlug: null,
  hoverDropSlot: null,
  hoverTrash: false,
  openTeraSlot: null,
  preferTypeDiversity: true,
  previousSlots: null,
  saveNotes: "",
  saveTitle: "",
  savingTeam: false,
  slots: fillSlotsFromMembers(props.initialMembers),
  toast: null,
  toastId: 0,
  toastUndoable: false,
  togglesVisible: true,
  vaultOpen: false,
  vaultState: VaultState.Idle(),
});

export const buildTeamFilters = (
  state: PlannerFiltersValue
): TeamFiltersValue => {
  let filters: TeamFiltersValue = {
    includeMiscForms: state.includeMiscForms,
  };

  if (state.colors.length > 0) {
    filters = { ...filters, colors: state.colors };
  }

  if (state.evolutionStages.length > 0) {
    filters = { ...filters, evolutionStages: state.evolutionStages };
  }

  if (state.excludeTypes.length > 0) {
    filters = { ...filters, excludeTypes: state.excludeTypes };
  }

  if (state.experienceGroups.length > 0) {
    filters = { ...filters, experienceGroups: state.experienceGroups };
  }

  if (state.generations.length > 0) {
    filters = { ...filters, generations: state.generations };
  }

  if (state.hms.length > 0) {
    filters = { ...filters, hms: state.hms };
  }

  if (state.includeTypes.length > 0) {
    filters = { ...filters, includeTypes: state.includeTypes };
  }

  if (state.query.trim().length > 0) {
    filters = { ...filters, query: state.query };
  }

  if (state.silhouettes.length > 0) {
    filters = { ...filters, silhouettes: state.silhouettes };
  }

  if (state.tags.length > 0) {
    filters = { ...filters, tags: state.tags };
  }

  if (state.versions.length > 0) {
    filters = { ...filters, versions: state.versions };
  }

  return filters;
};
