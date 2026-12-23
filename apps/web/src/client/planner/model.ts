import {
  EvolutionStage,
  ExperienceGroup,
  PokemonColor,
  PokemonTagFilter,
  PokemonTypeName,
  SavedTeam,
  TeamMemberSpec,
} from "@poketeam/core/domain";
import type { TeamFiltersValue } from "@poketeam/core/domain";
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

export const PlannerPageMode = UiSchema.TaggedEnum({
  GamePicker: {},
  TeamPlanner: { gameSlug: Schema.NonEmptyString },
});

export type PlannerPageModeValue = typeof PlannerPageMode.Type;

export const PlannerProps = Schema.Struct({
  initialGameSlug: Schema.optionalKey(Schema.NonEmptyString),
  initialMembers: Schema.Array(TeamMemberSpec),
});

export type PlannerPropsValue = typeof PlannerProps.Type;

export const PlannerModel = Schema.Struct({
  analysisOpen: Schema.Boolean,
  colors: Schema.Array(PokemonColor),
  dexVisibleLimits: Schema.Record(Schema.String, Schema.Int),
  dragSource: DragSource,
  evolutionStages: Schema.Array(EvolutionStage),
  excludeTypes: Schema.Array(PokemonTypeName),
  experienceGroups: Schema.Array(ExperienceGroup),
  filtersOpen: Schema.Boolean,
  gameQuery: Schema.String,
  generations: Schema.Array(Schema.Int),
  highlightedSlug: Schema.NullOr(Schema.String),
  hms: Schema.Array(Schema.String),
  hoverDropSlot: Schema.NullOr(Schema.Int),
  hoverTrash: Schema.Boolean,
  includeMiscForms: Schema.Boolean,
  includeTypes: Schema.Array(PokemonTypeName),
  mode: PlannerPageMode,
  openTeraSlot: Schema.NullOr(Schema.Int),
  preferTypeDiversity: Schema.Boolean,
  previousSlots: Schema.NullOr(Schema.Array(Schema.NullOr(TeamMemberSpec))),
  query: Schema.String,
  saveNotes: Schema.String,
  saveTitle: Schema.String,
  savingTeam: Schema.Boolean,
  silhouettes: Schema.Array(Schema.Int),
  slots: Schema.Array(Schema.NullOr(TeamMemberSpec)),
  tags: Schema.Array(PokemonTagFilter),
  toast: Schema.NullOr(Schema.String),
  toastId: Schema.Int,
  toastUndoable: Schema.Boolean,
  togglesVisible: Schema.Boolean,
  vaultOpen: Schema.Boolean,
  vaultState: VaultState,
  versions: Schema.Array(Schema.String),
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
  colors: [],
  dexVisibleLimits: {},
  dragSource: DragSource.None(),
  evolutionStages: [],
  excludeTypes: [],
  experienceGroups: [],
  filtersOpen: false,
  gameQuery: "",
  generations: [],
  highlightedSlug: null,
  hms: [],
  hoverDropSlot: null,
  hoverTrash: false,
  includeMiscForms: false,
  includeTypes: [],
  mode:
    props.initialGameSlug === undefined
      ? PlannerPageMode.GamePicker()
      : PlannerPageMode.TeamPlanner({ gameSlug: props.initialGameSlug }),
  openTeraSlot: null,
  preferTypeDiversity: true,
  previousSlots: null,
  query: "",
  saveNotes: "",
  saveTitle: "",
  savingTeam: false,
  silhouettes: [],
  slots: fillSlotsFromMembers(props.initialMembers),
  tags: [],
  toast: null,
  toastId: 0,
  toastUndoable: false,
  togglesVisible: true,
  vaultOpen: false,
  vaultState: VaultState.Idle(),
  versions: [],
});

export const buildFiltersFromModel = (
  model: PlannerModelValue
): TeamFiltersValue => {
  let filters: TeamFiltersValue = {
    includeMiscForms: model.includeMiscForms,
  };

  if (model.colors.length > 0) {
    filters = { ...filters, colors: model.colors };
  }

  if (model.evolutionStages.length > 0) {
    filters = { ...filters, evolutionStages: model.evolutionStages };
  }

  if (model.excludeTypes.length > 0) {
    filters = { ...filters, excludeTypes: model.excludeTypes };
  }

  if (model.experienceGroups.length > 0) {
    filters = { ...filters, experienceGroups: model.experienceGroups };
  }

  if (model.generations.length > 0) {
    filters = { ...filters, generations: model.generations };
  }

  if (model.hms.length > 0) {
    filters = { ...filters, hms: model.hms };
  }

  if (model.includeTypes.length > 0) {
    filters = { ...filters, includeTypes: model.includeTypes };
  }

  if (model.query.trim().length > 0) {
    filters = { ...filters, query: model.query };
  }

  if (model.silhouettes.length > 0) {
    filters = { ...filters, silhouettes: model.silhouettes };
  }

  if (model.tags.length > 0) {
    filters = { ...filters, tags: model.tags };
  }

  if (model.versions.length > 0) {
    filters = { ...filters, versions: model.versions };
  }

  return filters;
};
