import { decodeTeamHash, getFixedTeraType } from "@poketeam/core/domain";
import { Effect, Option, Stream } from "effect";
import { Subscription } from "effect/ui";
import { Html, HtmlSubscription } from "effect/ui/html";

import { appView } from "../../features/app-view.js";
import {
  CopyShareUrlCmd,
  DeleteSavedTeamCmd,
  FocusSearchCmd,
  LoadVaultCmd,
  RandomizeTeamCmd,
  SaveTeamCmd,
  SyncBrowserUrlCmd,
} from "./command.js";
import { PlannerMessage } from "./message.js";
import {
  buildFiltersFromModel,
  compactMembersFromSlots,
  DragSource,
  emptySlots,
  fillSlotsFromMembers,
  initialPlannerModel,
  PlannerModel,
  PlannerPageMode,
  PlannerProps,
  VaultState,
} from "./model.js";
import type { PlannerModelValue } from "./model.js";
import {
  activeGameSlug,
  assignDexToSlot,
  rebuildMember,
  sharePathFor,
  swapSlots,
  toggleInList,
} from "./slots.js";

const toastPatch = (
  model: PlannerModelValue,
  toast: string,
  undoable = false
) => ({
  toast,
  toastId: model.toastId + 1,
  toastUndoable: undoable,
});

export const PlannerApp = Html.component({
  message: PlannerMessage,
  model: PlannerModel,
  name: "PlannerApp",
  props: PlannerProps,
}).make({
  init: ({ props }) => initialPlannerModel(props),
  subscriptions: ({ model }) => [
    HtmlSubscription.shortcuts(
      [
        {
          key: "Escape",
          message: PlannerMessage.PressedEscape(),
          whileModal: true,
          whileTyping: true,
        },
        {
          key: "z",
          message: PlannerMessage.UndidSlots(),
          mod: true,
        },
        {
          key: "/",
          message: PlannerMessage.FocusedSearch(),
        },
      ],
      { preventDefault: true }
    ),
    model.toast !== null &&
      Subscription.make("toast-dismiss", model.toastId, () =>
        Stream.fromEffect(
          Effect.sleep("4 seconds").pipe(
            Effect.as(PlannerMessage.ClearedToast())
          )
        )
      ),
  ],
  update: {
    ClearedFilters: ($) =>
      $.evolve({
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
      }),
    ClearedHighlight: ($) => $.evolve({ highlightedSlug: null }),
    ClearedTeam: ($) => {
      const gameSlug = activeGameSlug($.model);
      const nextSlots = emptySlots();

      const updated = $.evolve({
        ...toastPatch($.model, "Team cleared", true),
        openTeraSlot: null,
        previousSlots: $.model.slots,
        slots: nextSlots,
      });

      return gameSlug === null
        ? updated
        : updated.run(
            SyncBrowserUrlCmd.make({ url: sharePathFor(gameSlug, nextSlots) })
          );
    },
    ClearedToast: ($) => $.evolve({ toast: null, toastUndoable: false }),
    ClosedTeraPicker: ($) => $.evolve({ openTeraSlot: null }),
    ClosedVault: ($) => $.evolve({ vaultOpen: false }),
    CopiedShareLink: ($, { url }) =>
      $.evolve(toastPatch($.model, `Link copied: ${url}`)),
    DeletedSavedTeam: ($, { id }) =>
      $.evolve({
        ...toastPatch($.model, "Saved team deleted"),
        vaultState: VaultState.match($.model.vaultState, {
          Failed: (s) => s,
          Idle: (s) => s,
          Loaded: ({ teams }) =>
            VaultState.Loaded({
              teams: teams.filter((team) => team.id !== id),
            }),
          Loading: (s) => s,
        }),
      }),
    DeletedSavedTeamFailed: ($, { message }) =>
      $.evolve(toastPatch($.model, `Delete failed: ${message}`)),
    DroppedDexOnSlot: ($, { slotIndex, slug }) => {
      const gameSlug = activeGameSlug($.model);
      const nextSlots = assignDexToSlot($.model, slug, slotIndex);

      const updated = $.evolve({
        dragSource: DragSource.None(),
        hoverDropSlot: null,
        hoverTrash: false,
        previousSlots: $.model.slots,
        slots: nextSlots,
      });

      return gameSlug === null
        ? updated
        : updated.run(
            SyncBrowserUrlCmd.make({ url: sharePathFor(gameSlug, nextSlots) })
          );
    },
    DroppedSlotOnSlot: ($, { fromIndex, toIndex }) => {
      const gameSlug = activeGameSlug($.model);
      const nextSlots = swapSlots($.model.slots, fromIndex, toIndex);

      const updated = $.evolve({
        dragSource: DragSource.None(),
        hoverDropSlot: null,
        hoverTrash: false,
        openTeraSlot: null,
        previousSlots: $.model.slots,
        slots: nextSlots,
      });

      return gameSlug === null
        ? updated
        : updated.run(
            SyncBrowserUrlCmd.make({ url: sharePathFor(gameSlug, nextSlots) })
          );
    },
    DroppedSlotOnTrash: ($, { slotIndex }) => {
      const gameSlug = activeGameSlug($.model);

      const nextSlots = $.model.slots.map((slot, index) =>
        index === slotIndex ? null : slot
      );

      const updated = $.evolve({
        ...toastPatch($.model, "Removed from party", true),
        dragSource: DragSource.None(),
        hoverDropSlot: null,
        hoverTrash: false,
        openTeraSlot: null,
        previousSlots: $.model.slots,
        slots: nextSlots,
      });

      return gameSlug === null
        ? updated
        : updated.run(
            SyncBrowserUrlCmd.make({ url: sharePathFor(gameSlug, nextSlots) })
          );
    },
    EndedDrag: ($) =>
      $.evolve({
        dragSource: DragSource.None(),
        hoverDropSlot: null,
        hoverTrash: false,
      }),
    EnteredSlotDropTarget: ($, { slotIndex }) =>
      $.evolve({ hoverDropSlot: slotIndex }),
    EnteredTrashDropTarget: ($) => $.evolve({ hoverTrash: true }),
    FailedCopyShareLink: ($) =>
      $.evolve(toastPatch($.model, "Clipboard unavailable")),
    FailedLoadVault: ($, { message }) =>
      $.evolve({ vaultState: VaultState.Failed({ message }) }),
    FailedRandomize: ($, { message }) =>
      $.evolve(toastPatch($.model, `Randomize failed: ${message}`)),
    FailedSaveTeam: ($, { message }) =>
      $.evolve({
        ...toastPatch($.model, `Save failed: ${message}`),
        savingTeam: false,
      }),
    FocusedSearch: ($) => $.set($.model).run(FocusSearchCmd.make({})),
    HighlightedMember: ($, { slug }) => $.evolve({ highlightedSlug: slug }),
    LeftSlotDropTarget: ($, { slotIndex }) =>
      $.model.hoverDropSlot === slotIndex
        ? $.evolve({ hoverDropSlot: null })
        : $.model,
    LeftTrashDropTarget: ($) => $.evolve({ hoverTrash: false }),
    LoadedSavedTeam: ($, { gameSlug, members, title }) => {
      const nextSlots = fillSlotsFromMembers(members);

      return $.evolve({
        ...toastPatch($.model, `Loaded "${title}"`, true),
        mode: PlannerPageMode.TeamPlanner({ gameSlug }),
        openTeraSlot: null,
        previousSlots: $.model.slots,
        slots: nextSlots,
        vaultOpen: false,
      }).run(
        SyncBrowserUrlCmd.make({ url: sharePathFor(gameSlug, nextSlots) })
      );
    },
    LoadedVault: ($, { teams }) =>
      $.evolve({ vaultState: VaultState.Loaded({ teams }) }),
    MovedSlot: ($, { delta, slotIndex }) => {
      const targetIndex = slotIndex + delta;

      if (targetIndex < 0 || targetIndex >= 6) {
        return $.model;
      }

      const gameSlug = activeGameSlug($.model);
      const nextSlots = swapSlots($.model.slots, slotIndex, targetIndex);

      const updated = $.evolve({
        previousSlots: $.model.slots,
        slots: nextSlots,
      });

      return gameSlug === null
        ? updated
        : updated.run(
            SyncBrowserUrlCmd.make({ url: sharePathFor(gameSlug, nextSlots) })
          );
    },
    NoOp: ($) => $.model,
    OpenedTeraPicker: ($, { slotIndex }) => {
      const current = $.model.slots[slotIndex];
      const gameSlug = activeGameSlug($.model);

      if (current === null || current === undefined || gameSlug === null) {
        return $.model;
      }

      const fixed = getFixedTeraType(current.slug);

      if (fixed !== undefined) {
        const nextSlots = $.model.slots.map((slot, index) => {
          if (index !== slotIndex || slot === null) {
            return slot;
          }

          return rebuildMember({
            female: slot.female,
            shiny: slot.shiny,
            slug: slot.slug,
            teraType: slot.teraType === fixed ? undefined : fixed,
          });
        });

        return $.evolve({
          openTeraSlot: null,
          previousSlots: $.model.slots,
          slots: nextSlots,
        }).run(
          SyncBrowserUrlCmd.make({ url: sharePathFor(gameSlug, nextSlots) })
        );
      }

      return $.evolve({
        openTeraSlot: $.model.openTeraSlot === slotIndex ? null : slotIndex,
      });
    },
    OpenedVault: ($) => {
      const game = activeGameSlug($.model);

      return $.evolve({
        vaultOpen: true,
        vaultState: VaultState.Loading(),
      }).run(LoadVaultCmd.make(game === null ? {} : { game }));
    },
    PickedPokemon: ($, { slug }) => {
      const gameSlug = activeGameSlug($.model);

      if (gameSlug === null) {
        return $.model;
      }

      const existing = $.model.slots.findIndex((slot) => slot?.slug === slug);

      const nextSlots =
        existing === -1
          ? assignDexToSlot($.model, slug)
          : $.model.slots.map((slot, index) =>
              index === existing ? null : slot
            );

      return $.evolve({
        previousSlots: $.model.slots,
        slots: nextSlots,
      }).run(
        SyncBrowserUrlCmd.make({ url: sharePathFor(gameSlug, nextSlots) })
      );
    },
    PressedEscape: ($) => {
      if ($.model.openTeraSlot !== null) {
        return $.evolve({ openTeraSlot: null });
      }

      if ($.model.vaultOpen) {
        return $.evolve({ vaultOpen: false });
      }

      if ($.model.toast !== null) {
        return $.evolve({ toast: null, toastUndoable: false });
      }

      return $.model;
    },
    RandomizedTeam: ($, { members }) => {
      const gameSlug = activeGameSlug($.model);
      const nextSlots = fillSlotsFromMembers(members);

      const updated = $.evolve({
        ...toastPatch($.model, `Rolled ${members.length} Pokémon`, true),
        openTeraSlot: null,
        previousSlots: $.model.slots,
        slots: nextSlots,
      });

      return gameSlug === null
        ? updated
        : updated.run(
            SyncBrowserUrlCmd.make({ url: sharePathFor(gameSlug, nextSlots) })
          );
    },
    RemovedSlot: ($, { slotIndex }) => {
      const gameSlug = activeGameSlug($.model);

      const nextSlots = $.model.slots.map((slot, index) =>
        index === slotIndex ? null : slot
      );

      const updated = $.evolve({
        openTeraSlot:
          $.model.openTeraSlot === slotIndex ? null : $.model.openTeraSlot,
        previousSlots: $.model.slots,
        slots: nextSlots,
      });

      return gameSlug === null
        ? updated
        : updated.run(
            SyncBrowserUrlCmd.make({ url: sharePathFor(gameSlug, nextSlots) })
          );
    },
    RequestedCopyShareLink: ($) => {
      const gameSlug = activeGameSlug($.model);

      if (gameSlug === null) {
        return $.model;
      }

      return $.set($.model).run(
        CopyShareUrlCmd.make({ path: sharePathFor(gameSlug, $.model.slots) })
      );
    },
    RequestedDeleteSavedTeam: ($, { id }) =>
      $.set($.model).run(DeleteSavedTeamCmd.make({ id })),
    RequestedRandomize: ($) => {
      const game = activeGameSlug($.model);

      if (game === null) {
        return $.model;
      }

      return $.evolve({ query: "" }).run(
        RandomizeTeamCmd.make({
          filters: buildFiltersFromModel({ ...$.model, query: "" }),
          game,
          preferTypeDiversity: $.model.preferTypeDiversity,
        })
      );
    },
    RequestedSaveTeam: ($) => {
      const game = activeGameSlug($.model);
      const title = $.model.saveTitle.trim();
      const members = compactMembersFromSlots($.model.slots);

      if (game === null) {
        return $.model;
      }

      if (title.length === 0) {
        return $.evolve(
          toastPatch($.model, "Enter a team title before saving")
        );
      }

      if (members.length === 0) {
        return $.evolve(toastPatch($.model, "Add at least one Pokémon first"));
      }

      const trimmedNotes = $.model.saveNotes.trim();

      const savePayload =
        trimmedNotes.length === 0
          ? { game, members, title }
          : { game, members, notes: trimmedNotes, title };

      return $.evolve({ savingTeam: true }).run(SaveTeamCmd.make(savePayload));
    },
    SavedTeamSucceeded: ($, { team }) =>
      $.evolve({
        ...toastPatch($.model, `Saved "${team.title}"`),
        saveNotes: "",
        saveTitle: "",
        savingTeam: false,
        vaultState: VaultState.match($.model.vaultState, {
          Failed: () => VaultState.Loaded({ teams: [team] }),
          Idle: () => VaultState.Loaded({ teams: [team] }),
          Loaded: ({ teams }) => VaultState.Loaded({ teams: [team, ...teams] }),
          Loading: () => VaultState.Loaded({ teams: [team] }),
        }),
      }),
    SelectedGame: ($, { gameSlug }) => {
      const nextSlots = emptySlots();

      return $.evolve({
        colors: [],
        evolutionStages: [],
        excludeTypes: [],
        experienceGroups: [],
        generations: [],
        hms: [],
        includeMiscForms: false,
        includeTypes: [],
        mode: PlannerPageMode.TeamPlanner({ gameSlug }),
        openTeraSlot: null,
        previousSlots: null,
        query: "",
        silhouettes: [],
        slots: nextSlots,
        tags: [],
        toast: null,
        toastUndoable: false,
        versions: [],
      }).run(SyncBrowserUrlCmd.make({ url: `/plan/${gameSlug}#${gameSlug}` }));
    },
    SelectedTeraType: ($, { slotIndex, teraType }) => {
      const gameSlug = activeGameSlug($.model);

      const nextSlots = $.model.slots.map((slot, index) => {
        if (index !== slotIndex || slot === null) {
          return slot;
        }

        return rebuildMember({
          female: slot.female,
          shiny: slot.shiny,
          slug: slot.slug,
          teraType: teraType ?? undefined,
        });
      });

      const updated = $.evolve({
        openTeraSlot: null,
        previousSlots: $.model.slots,
        slots: nextSlots,
      });

      return gameSlug === null
        ? updated
        : updated.run(
            SyncBrowserUrlCmd.make({ url: sharePathFor(gameSlug, nextSlots) })
          );
    },
    StartedDexDrag: ($, { slug }) =>
      $.evolve({ dragSource: DragSource.DexCard({ slug }) }),
    StartedSlotDrag: ($, { slotIndex }) =>
      $.evolve({ dragSource: DragSource.TeamSlot({ slotIndex }) }),
    SyncedLocation: ($, { gameSlug, hash }) => {
      const decoded = decodeTeamHash(hash);

      if (Option.isSome(decoded)) {
        return $.evolve({
          mode: PlannerPageMode.TeamPlanner({ gameSlug: decoded.value.game }),
          previousSlots: null,
          slots: fillSlotsFromMembers(decoded.value.members),
        });
      }

      if (gameSlug !== undefined) {
        return $.evolve({
          mode: PlannerPageMode.TeamPlanner({ gameSlug }),
        });
      }

      return $.evolve({ mode: PlannerPageMode.GamePicker() });
    },
    ToggledAnalysis: ($) => $.evolve({ analysisOpen: !$.model.analysisOpen }),
    ToggledColorFilter: ($, { color }) =>
      $.evolve({ colors: toggleInList($.model.colors, color) }),
    ToggledDiversityMode: ($) =>
      $.evolve({ preferTypeDiversity: !$.model.preferTypeDiversity }),
    ToggledEvolutionFilter: ($, { stage }) =>
      $.evolve({
        evolutionStages: toggleInList($.model.evolutionStages, stage),
      }),
    ToggledExcludeTypeFilter: ($, { typeName }) =>
      $.evolve({ excludeTypes: toggleInList($.model.excludeTypes, typeName) }),
    ToggledExperienceFilter: ($, { group }) =>
      $.evolve({
        experienceGroups: toggleInList($.model.experienceGroups, group),
      }),
    ToggledFiltersDrawer: ($) =>
      $.evolve({ filtersOpen: !$.model.filtersOpen }),
    ToggledGender: ($, { slotIndex }) => {
      const gameSlug = activeGameSlug($.model);

      const nextSlots = $.model.slots.map((slot, index) => {
        if (index !== slotIndex || slot === null) {
          return slot;
        }

        return rebuildMember({
          female: slot.female !== true,
          shiny: slot.shiny,
          slug: slot.slug,
          teraType: slot.teraType,
        });
      });

      const updated = $.evolve({
        previousSlots: $.model.slots,
        slots: nextSlots,
      });

      return gameSlug === null
        ? updated
        : updated.run(
            SyncBrowserUrlCmd.make({ url: sharePathFor(gameSlug, nextSlots) })
          );
    },
    ToggledGenerationFilter: ($, { generation }) =>
      $.evolve({ generations: toggleInList($.model.generations, generation) }),
    ToggledHmFilter: ($, { hm }) =>
      $.evolve({ hms: toggleInList($.model.hms, hm) }),
    ToggledIncludeTypeFilter: ($, { typeName }) =>
      $.evolve({ includeTypes: toggleInList($.model.includeTypes, typeName) }),
    ToggledMiscForms: ($) =>
      $.evolve({ includeMiscForms: !$.model.includeMiscForms }),
    ToggledShiny: ($, { slotIndex }) => {
      const gameSlug = activeGameSlug($.model);

      const nextSlots = $.model.slots.map((slot, index) => {
        if (index !== slotIndex || slot === null) {
          return slot;
        }

        return rebuildMember({
          female: slot.female,
          shiny: slot.shiny !== true,
          slug: slot.slug,
          teraType: slot.teraType,
        });
      });

      const updated = $.evolve({
        previousSlots: $.model.slots,
        slots: nextSlots,
      });

      return gameSlug === null
        ? updated
        : updated.run(
            SyncBrowserUrlCmd.make({ url: sharePathFor(gameSlug, nextSlots) })
          );
    },
    ToggledSilhouetteFilter: ($, { silhouette }) =>
      $.evolve({ silhouettes: toggleInList($.model.silhouettes, silhouette) }),
    ToggledTagFilter: ($, { tag }) =>
      $.evolve({ tags: toggleInList($.model.tags, tag) }),
    ToggledTogglesBar: ($) =>
      $.evolve({ togglesVisible: !$.model.togglesVisible }),
    ToggledVersionFilter: ($, { version }) =>
      $.evolve({ versions: toggleInList($.model.versions, version) }),
    UndidSlots: ($) => {
      if ($.model.previousSlots === null) {
        return $.model;
      }

      const gameSlug = activeGameSlug($.model);
      const restored = $.model.previousSlots;

      const updated = $.evolve({
        ...toastPatch($.model, "Undid last change"),
        openTeraSlot: null,
        previousSlots: null,
        slots: restored,
      });

      return gameSlug === null
        ? updated
        : updated.run(
            SyncBrowserUrlCmd.make({ url: sharePathFor(gameSlug, restored) })
          );
    },
    UpdatedGameQuery: ($, { value }) => $.evolve({ gameQuery: value }),
    UpdatedQuery: ($, { value }) => $.evolve({ query: value }),
    UpdatedSaveNotes: ($, { value }) => $.evolve({ saveNotes: value }),
    UpdatedSaveTitle: ($, { value }) => $.evolve({ saveTitle: value }),
  },
  view: (h, model) => appView(h, model),
});
