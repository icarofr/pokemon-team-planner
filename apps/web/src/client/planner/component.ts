import {
  decodeTeamHash,
  getFixedTeraType,
} from "@poketeam/core/planner-client";
import type { TeamMemberSpecValue } from "@poketeam/core/planner-client";
import { Effect, Option, Stream } from "effect";
import { Command, Subscription } from "effect/ui";
import { Html, HtmlSubscription } from "effect/ui/html";

import { appView } from "../../features/app-view.js";
import {
  CopyShareUrlCmd,
  DeleteSavedTeamCmd,
  FocusSearchCmd,
  LoadVaultCmd,
  NavigateToUrlCmd,
  RandomizeTeamCmd,
  ReadInitialHashCmd,
  SaveTeamCmd,
  ScrollToSectionCmd,
  SyncBrowserUrlCmd,
} from "./command.js";
import { dexReveals, hashChanges } from "./location.js";
import { PlannerMessage } from "./message.js";
import {
  buildTeamFilters,
  compactMembersFromSlots,
  DragSource,
  emptySlots,
  fillSlotsFromMembers,
  initialPlannerModel,
  PlannerModel,
  PlannerProps,
  VaultState,
} from "./model.js";
import type { PlannerModelValue } from "./model.js";
import {
  assignDexToSlot,
  rebuildMember,
  sharePathFor,
  swapSlots,
} from "./slots.js";
import {
  clearSlotAt,
  expandSectionLimits,
  resetFiltersPatch,
  toastPatch,
  toggleFilterFacet,
  updateSlotAt,
} from "./transitions.js";

const clearDragPatch = {
  dragSource: DragSource.None(),
  hoverDropSlot: null,
  hoverTrash: false,
} as const;

const slotCommitPatch = (
  model: PlannerModelValue,
  nextSlots: readonly (TeamMemberSpecValue | null)[],
  extra?: Partial<PlannerModelValue>
) => ({
  previousSlots: model.slots,
  slots: nextSlots,
  ...extra,
});

const syncSlotsUrl = (
  gameSlug: string,
  nextSlots: readonly (TeamMemberSpecValue | null)[],
  scrollToTop?: boolean
) =>
  SyncBrowserUrlCmd.make(
    scrollToTop === true
      ? {
          scrollToTop: true,
          url: sharePathFor(gameSlug, nextSlots),
        }
      : { url: sharePathFor(gameSlug, nextSlots) }
  );

export const PlannerApp = Html.component({
  message: PlannerMessage,
  model: PlannerModel,
  name: "PlannerApp",
  props: PlannerProps,
}).make({
  init: ($) =>
    $.set(initialPlannerModel($.props)).run(
      ReadInitialHashCmd.make({}).pipe(Command.skipOnRestore)
    ),
  subscriptions: ({ model }) => [
    hashChanges,
    dexReveals,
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
    ClearedFilters: ($) => $.evolve(resetFiltersPatch),
    ClearedHighlight: ($) => $.evolve({ highlightedSlug: null }),
    ClearedTeam: ($) => {
      const nextSlots = emptySlots();

      return $.evolve(
        slotCommitPatch($.model, nextSlots, {
          ...toastPatch($.model, "Team cleared", true),
          openTeraSlot: null,
        })
      ).run(syncSlotsUrl($.model.gameSlug, nextSlots));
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
      const nextSlots = assignDexToSlot($.model, slug, slotIndex);

      return $.evolve(slotCommitPatch($.model, nextSlots, clearDragPatch)).run(
        syncSlotsUrl($.model.gameSlug, nextSlots)
      );
    },
    DroppedSlotOnSlot: ($, { fromIndex, toIndex }) => {
      const nextSlots = swapSlots($.model.slots, fromIndex, toIndex);

      return $.evolve(
        slotCommitPatch($.model, nextSlots, {
          ...clearDragPatch,
          openTeraSlot: null,
        })
      ).run(syncSlotsUrl($.model.gameSlug, nextSlots));
    },
    DroppedSlotOnTrash: ($, { slotIndex }) => {
      const nextSlots = clearSlotAt($.model.slots, slotIndex);

      return $.evolve(
        slotCommitPatch($.model, nextSlots, {
          ...clearDragPatch,
          ...toastPatch($.model, "Removed from party", true),
          openTeraSlot: null,
        })
      ).run(syncSlotsUrl($.model.gameSlug, nextSlots));
    },
    EndedDrag: ($) => $.evolve(clearDragPatch),
    EnteredSlotDropTarget: ($, { slotIndex }) =>
      $.evolve({ hoverDropSlot: slotIndex }),
    EnteredTrashDropTarget: ($) => $.evolve({ hoverTrash: true }),
    ExpandedDexSection: ($, { slug, step }) =>
      $.evolve({
        dexVisibleLimits: expandSectionLimits(
          $.model.dexVisibleLimits,
          slug,
          step
        ),
      }),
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
    JumpedToDexSection: ($, { slug }) =>
      $.set($.model).run(ScrollToSectionCmd.make({ slug })),
    LeftSlotDropTarget: ($, { slotIndex }) =>
      $.model.hoverDropSlot === slotIndex
        ? $.evolve({ hoverDropSlot: null })
        : $.model,
    LeftTrashDropTarget: ($) => $.evolve({ hoverTrash: false }),
    LoadedSavedTeam: ($, { gameSlug, members, title }) => {
      const nextSlots = fillSlotsFromMembers(members);

      if (gameSlug !== $.model.gameSlug) {
        return $.evolve({ vaultOpen: false }).run(
          NavigateToUrlCmd.make({ url: sharePathFor(gameSlug, nextSlots) })
        );
      }

      return $.evolve(
        slotCommitPatch($.model, nextSlots, {
          ...toastPatch($.model, `Loaded "${title}"`, true),
          dexVisibleLimits: {},
          openTeraSlot: null,
          vaultOpen: false,
        })
      ).run(syncSlotsUrl($.model.gameSlug, nextSlots, true));
    },
    LoadedVault: ($, { teams }) =>
      $.evolve({ vaultState: VaultState.Loaded({ teams }) }),
    MovedSlot: ($, { delta, slotIndex }) => {
      const targetIndex = slotIndex + delta;

      if (targetIndex < 0 || targetIndex >= 6) {
        return $.model;
      }

      const nextSlots = swapSlots($.model.slots, slotIndex, targetIndex);

      return $.evolve(slotCommitPatch($.model, nextSlots)).run(
        syncSlotsUrl($.model.gameSlug, nextSlots)
      );
    },
    NoOp: ($) => $.model,
    OpenedTeraPicker: ($, { slotIndex }) => {
      const current = $.model.slots[slotIndex];

      if (current === null || current === undefined) {
        return $.model;
      }

      const fixed = getFixedTeraType(current.slug);

      if (fixed !== undefined) {
        const nextSlots = updateSlotAt($.model.slots, slotIndex, (slot) =>
          rebuildMember({
            female: slot.female,
            shiny: slot.shiny,
            slug: slot.slug,
            teraType: slot.teraType === fixed ? undefined : fixed,
          })
        );

        return $.evolve(
          slotCommitPatch($.model, nextSlots, { openTeraSlot: null })
        ).run(syncSlotsUrl($.model.gameSlug, nextSlots));
      }

      return $.evolve({
        openTeraSlot: $.model.openTeraSlot === slotIndex ? null : slotIndex,
      });
    },
    OpenedVault: ($) =>
      $.evolve({
        openTeraSlot: null,
        vaultOpen: true,
        vaultState: VaultState.Loading(),
      }).run(LoadVaultCmd.make({ game: $.model.gameSlug })),
    PickedPokemon: ($, { slug }) => {
      const existing = $.model.slots.findIndex((slot) => slot?.slug === slug);

      const nextSlots =
        existing === -1
          ? assignDexToSlot($.model, slug)
          : clearSlotAt($.model.slots, existing);

      return $.evolve(slotCommitPatch($.model, nextSlots)).run(
        syncSlotsUrl($.model.gameSlug, nextSlots)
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
      const nextSlots = fillSlotsFromMembers(members);

      return $.evolve(
        slotCommitPatch($.model, nextSlots, {
          ...toastPatch($.model, `Rolled ${members.length} Pokémon`, true),
          openTeraSlot: null,
        })
      ).run(syncSlotsUrl($.model.gameSlug, nextSlots));
    },
    RemovedSlot: ($, { slotIndex }) => {
      const nextSlots = clearSlotAt($.model.slots, slotIndex);

      return $.evolve(
        slotCommitPatch($.model, nextSlots, {
          ...toastPatch($.model, "Removed from party", true),
          openTeraSlot:
            $.model.openTeraSlot === slotIndex ? null : $.model.openTeraSlot,
        })
      ).run(syncSlotsUrl($.model.gameSlug, nextSlots));
    },
    RequestedCopyShareLink: ($) =>
      $.set($.model).run(
        CopyShareUrlCmd.make({
          path: sharePathFor($.model.gameSlug, $.model.slots),
        })
      ),
    RequestedDeleteSavedTeam: ($, { id }) =>
      $.set($.model).run(DeleteSavedTeamCmd.make({ id })),
    RequestedRandomize: ($) => {
      const nextFilters = { ...$.model.filters, query: "" };

      return $.evolve({ filters: nextFilters }).run(
        RandomizeTeamCmd.make({
          filters: buildTeamFilters(nextFilters),
          game: $.model.gameSlug,
          preferTypeDiversity: $.model.preferTypeDiversity,
        })
      );
    },
    RequestedSaveTeam: ($) => {
      const title = $.model.saveTitle.trim();
      const members = compactMembersFromSlots($.model.slots);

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
          ? { game: $.model.gameSlug, members, title }
          : { game: $.model.gameSlug, members, notes: trimmedNotes, title };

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
    SelectedTeraType: ($, { slotIndex, teraType }) => {
      const nextSlots = updateSlotAt($.model.slots, slotIndex, (slot) =>
        rebuildMember({
          female: slot.female,
          shiny: slot.shiny,
          slug: slot.slug,
          teraType: teraType ?? undefined,
        })
      );

      return $.evolve(
        slotCommitPatch($.model, nextSlots, { openTeraSlot: null })
      ).run(syncSlotsUrl($.model.gameSlug, nextSlots));
    },
    StartedDexDrag: ($, { slug }) =>
      $.evolve({ dragSource: DragSource.DexCard({ slug }) }),
    StartedSlotDrag: ($, { slotIndex }) =>
      $.evolve({ dragSource: DragSource.TeamSlot({ slotIndex }) }),
    SyncedLocation: ($, { hash }) => {
      const decoded = decodeTeamHash(hash);

      if (Option.isNone(decoded)) {
        return $.model;
      }

      if (decoded.value.game !== $.model.gameSlug) {
        return $.set($.model).run(
          NavigateToUrlCmd.make({
            url: `/plan/${decoded.value.game}${hash}`,
          })
        );
      }

      return $.evolve({
        previousSlots: null,
        slots: fillSlotsFromMembers(decoded.value.members),
      });
    },
    ToggledAnalysis: ($) => $.evolve({ analysisOpen: !$.model.analysisOpen }),
    ToggledDiversityMode: ($) =>
      $.evolve({ preferTypeDiversity: !$.model.preferTypeDiversity }),
    ToggledFilter: ($, { facet }) =>
      $.evolve({ filters: toggleFilterFacet($.model.filters, facet) }),
    ToggledFiltersDrawer: ($) =>
      $.evolve({ filtersOpen: !$.model.filtersOpen }),
    ToggledGender: ($, { slotIndex }) => {
      const nextSlots = updateSlotAt($.model.slots, slotIndex, (slot) =>
        rebuildMember({
          female: slot.female !== true,
          shiny: slot.shiny,
          slug: slot.slug,
          teraType: slot.teraType,
        })
      );

      return $.evolve(slotCommitPatch($.model, nextSlots)).run(
        syncSlotsUrl($.model.gameSlug, nextSlots)
      );
    },
    ToggledShiny: ($, { slotIndex }) => {
      const nextSlots = updateSlotAt($.model.slots, slotIndex, (slot) =>
        rebuildMember({
          female: slot.female,
          shiny: slot.shiny !== true,
          slug: slot.slug,
          teraType: slot.teraType,
        })
      );

      return $.evolve(slotCommitPatch($.model, nextSlots)).run(
        syncSlotsUrl($.model.gameSlug, nextSlots)
      );
    },
    ToggledTogglesBar: ($) =>
      $.evolve({ togglesVisible: !$.model.togglesVisible }),
    UndidSlots: ($) => {
      if ($.model.previousSlots === null) {
        return $.model;
      }

      const restored = $.model.previousSlots;

      return $.evolve(
        slotCommitPatch($.model, restored, {
          ...toastPatch($.model, "Undid last change"),
          openTeraSlot: null,
          previousSlots: null,
        })
      ).run(syncSlotsUrl($.model.gameSlug, restored));
    },
    UpdatedQuery: ($, { value }) =>
      $.evolve({ filters: { ...$.model.filters, query: value } }),
    UpdatedSaveNotes: ($, { value }) => $.evolve({ saveNotes: value }),
    UpdatedSaveTitle: ($, { value }) => $.evolve({ saveTitle: value }),
  },
  view: (h, model) => appView(h, model),
});
