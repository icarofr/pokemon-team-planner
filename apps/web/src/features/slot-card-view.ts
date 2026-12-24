import {
  formatSpritePath,
  getPokemonForGame,
} from "@poketeam/core/planner-client";
import type {
  GameSummaryValue,
  PokemonCardValue,
  PokemonTypeNameValue,
  TeamMemberSpecValue,
} from "@poketeam/core/planner-client";
import type { Html } from "effect/ui/html";

import { PlannerMessage } from "../client/planner/message.js";
import type { PlannerMessageValue } from "../client/planner/message.js";
import { DragSource } from "../client/planner/model.js";
import type { PlannerModelValue } from "../client/planner/model.js";
import { resolveDraggedSlug } from "../client/planner/slots.js";
import { teraPopoverView } from "./tera-popover-view.js";
import {
  chevronLeftIcon,
  chevronRightIcon,
  closeIcon,
  genderFemaleIcon,
  genderMaleIcon,
  pokeballMark,
  sparkleIcon,
  teraPrismIcon,
} from "./ui/icons.js";
import { Toggle } from "./ui/toggle.js";
import {
  capitalizeLabel,
  typeColorVar,
  typeInkVar,
  typePill,
} from "./ui/type-badge.js";

type PlannerHtml = Html.H<PlannerMessageValue>;

export const DEX_DRAG_MIME = "application/x-poketeam-dex";

export const SLOT_DRAG_MIME = "application/x-poketeam-slot";

const parseSlotDropMessage = (
  data: Readonly<Record<string, string>>,
  slotIndex: number
): PlannerMessageValue => {
  const fromSlot = data[SLOT_DRAG_MIME];

  if (fromSlot !== undefined && /^\d+$/u.test(fromSlot)) {
    return PlannerMessage.DroppedSlotOnSlot({
      fromIndex: Math.trunc(Number(fromSlot)),
      toIndex: slotIndex,
    });
  }

  const dexSlug = data[DEX_DRAG_MIME];

  if (dexSlug !== undefined && dexSlug.length > 0) {
    return PlannerMessage.DroppedDexOnSlot({
      slotIndex,
      slug: dexSlug,
    });
  }

  return PlannerMessage.NoOp();
};

const slotTogglesRow = (
  h: PlannerHtml,
  game: GameSummaryValue,
  card: PokemonCardValue,
  member: TeamMemberSpecValue,
  slotIndex: number
) =>
  h.div
    .class(
      "mt-2 flex items-center justify-center gap-1.5 border-t border-rule pt-2"
    )
    .children(
      card.hasGenderDiff
        ? Toggle(h, {
            class: "h-7 min-w-7 px-2",
            element: h.button.attr(
              "aria-label",
              member.female === true
                ? `Switch ${card.name} to male`
                : `Switch ${card.name} to female`
            ),
            onToggle: () => PlannerMessage.ToggledGender({ slotIndex }),
            props: { pressed: member.female === true },
          }).children(
            member.female === true
              ? genderFemaleIcon(h, "h-3.5 w-3.5")
              : genderMaleIcon(h, "h-3.5 w-3.5")
          )
        : false,
      card.shinyAllowed
        ? Toggle(h, {
            class:
              "h-7 min-w-7 px-2 data-[pressed]:border-gold-border data-[pressed]:bg-gold-soft data-[pressed]:text-gold",
            element: h.button.attr(
              "aria-label",
              member.shiny === true
                ? `Disable shiny for ${card.name}`
                : `Enable shiny for ${card.name}`
            ),
            onToggle: () => PlannerMessage.ToggledShiny({ slotIndex }),
            props: { pressed: member.shiny === true },
          }).children(sparkleIcon(h, "h-3.5 w-3.5"))
        : false,
      game.tera && card.teraAllowed
        ? Toggle(h, {
            class: "h-7 gap-1 px-2.5 text-[11px]",
            element: h.button.attr(
              "aria-label",
              `Choose Tera type for ${card.name}`
            ),
            onToggle: () => PlannerMessage.OpenedTeraPicker({ slotIndex }),
            props: { pressed: member.teraType !== undefined },
          }).children(
            teraPrismIcon(h, "h-3 w-3"),
            member.teraType === undefined
              ? "Tera"
              : capitalizeLabel(member.teraType)
          )
        : false
    );

const slotOrderBadge = (h: PlannerHtml, slotIndex: number, filled: boolean) => {
  if (slotIndex === 0) {
    return h.span
      .class(
        "inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold leading-none",
        filled
          ? "bg-accent-soft text-on-accent-soft"
          : "bg-surface-elevated text-muted-foreground"
      )
      .children("Lead");
  }

  return h.span
    .class(
      "inline-flex h-5 w-5 items-center justify-center rounded-full bg-surface-elevated font-mono text-[11px] font-semibold tabular-nums text-muted-foreground"
    )
    .children(String(slotIndex + 1));
};

const slotHeaderBar = (
  h: PlannerHtml,
  card: PokemonCardValue,
  slotIndex: number
) =>
  h.div.class("flex items-center justify-between gap-1").children(
    slotOrderBadge(h, slotIndex, true),
    h.div.class("flex items-center gap-0.5").children(
      h.button
        .attr("type", "button")
        .attr("aria-label", `Move ${card.name} left`)
        .disabled(slotIndex === 0)
        .class(
          "poketeam-control inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-surface-elevated hover:text-foreground disabled:cursor-not-allowed disabled:opacity-30"
        )
        .on("click", PlannerMessage.MovedSlot({ delta: -1, slotIndex }))
        .children(chevronLeftIcon(h, "h-3.5 w-3.5")),
      h.button
        .attr("type", "button")
        .attr("aria-label", `Move ${card.name} right`)
        .disabled(slotIndex === 5)
        .class(
          "poketeam-control inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-surface-elevated hover:text-foreground disabled:cursor-not-allowed disabled:opacity-30"
        )
        .on("click", PlannerMessage.MovedSlot({ delta: 1, slotIndex }))
        .children(chevronRightIcon(h, "h-3.5 w-3.5")),
      h.button
        .attr("type", "button")
        .attr("aria-label", `Remove ${card.name} from team`)
        .class(
          "poketeam-control inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-negative-soft hover:text-negative"
        )
        .on("click", PlannerMessage.RemovedSlot({ slotIndex }))
        .children(closeIcon(h, "h-3.5 w-3.5"))
    )
  );

const slotSpriteBody = (
  h: PlannerHtml,
  card: PokemonCardValue,
  member: TeamMemberSpecValue,
  slotIndex: number,
  primaryType: PokemonTypeNameValue
) => {
  const spriteSrc = formatSpritePath({
    baseId: card.baseId,
    female: member.female,
    formId: card.formId,
    genders: card.genders,
    gmax: card.isGigantamaxVariant,
    shiny: member.shiny,
  });

  return h.button
    .attr("type", "button")
    .attr("title", `Click to remove ${card.name} or drag to reorder`)
    .class(
      "poketeam-slot-trigger poketeam-control my-0.5 flex cursor-grab flex-col items-center gap-1 rounded-xl px-2 py-1.5 active:cursor-grabbing"
    )
    .style({
      backgroundImage: `radial-gradient(circle at 50% 42%, color-mix(in srgb, ${typeColorVar(primaryType)} 20%, transparent) 0%, transparent 72%)`,
    })
    .on("click", PlannerMessage.RemovedSlot({ slotIndex }))
    .children(
      h.img.key(spriteSrc).attrs({
        alt: card.name,
        class:
          "poketeam-slot-sprite poketeam-sprite-lift h-[72px] w-[72px] object-contain",
        decoding: "async",
        height: "72",
        src: spriteSrc,
        width: "72",
      }),
      h.div
        .class("flex flex-col items-center text-center")
        .children(
          h.span
            .class(
              "font-display text-sm font-bold leading-tight text-foreground"
            )
            .children(card.name),
          card.formName === undefined
            ? false
            : h.span
                .class(
                  "mt-0.5 text-[11px] font-medium leading-tight text-muted-foreground"
                )
                .children(card.formName)
        )
    );
};

const emptySlotContent = (
  h: PlannerHtml,
  slotIndex: number,
  isDropActive: boolean,
  previewCard: PokemonCardValue | undefined
) =>
  h.div.class("flex flex-1 flex-col justify-between").children(
    h.div
      .class("flex items-center justify-between")
      .children(slotOrderBadge(h, slotIndex, false)),
    isDropActive && previewCard !== undefined
      ? h.div
          .class(
            "flex flex-1 flex-col items-center justify-center gap-1.5 py-2 text-center"
          )
          .children(
            h.img.attrs({
              alt: "",
              class: "h-14 w-14 object-contain opacity-65",
              decoding: "async",
              height: "56",
              src: previewCard.spritePath,
              width: "56",
            }),
            h.span
              .class("font-display text-xs font-bold text-cobalt")
              .children(`Place ${previewCard.name}`)
          )
      : h.div
          .class(
            "flex flex-1 flex-col items-center justify-center gap-2 py-4 text-center"
          )
          .children(
            h.div
              .class(
                "flex h-11 w-11 items-center justify-center rounded-full",
                isDropActive
                  ? "bg-brand-soft text-cobalt"
                  : "bg-surface-elevated text-muted-foreground/50"
              )
              .children(pokeballMark(h, "h-5 w-5")),
            h.span
              .class(
                "text-xs font-medium",
                isDropActive ? "text-cobalt" : "text-muted-foreground"
              )
              .children(isDropActive ? "Drop here" : "Pick or drop")
          )
  );

const swapPreviewBanner = (
  h: PlannerHtml,
  previewCard: PokemonCardValue | undefined
) =>
  previewCard === undefined
    ? false
    : h.div
        .attr("aria-hidden", "true")
        .class(
          "pointer-events-none absolute inset-x-2 top-2 z-10 flex items-center justify-center rounded-full bg-cobalt px-2 py-0.5 text-[11px] font-semibold text-on-cobalt shadow-xs"
        )
        .children(`Swap with ${previewCard.name}`);

const slotTypePills = (
  h: PlannerHtml,
  card: PokemonCardValue,
  teraType: PokemonTypeNameValue | undefined
) =>
  h.div.class("flex flex-wrap items-center justify-center gap-1").children(
    ...card.types.map((typeName) => typePill(h, typeName, true)),
    teraType === undefined
      ? false
      : h.span
          .key("tera-badge")
          .class(
            "inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-semibold leading-none ring-2 ring-gold-border"
          )
          .style({
            backgroundColor: typeColorVar(teraType),
            color: typeInkVar(teraType),
          })
          .children(teraPrismIcon(h, "h-3 w-3"), capitalizeLabel(teraType))
  );

const computeSlotFlags = (
  game: GameSummaryValue,
  model: PlannerModelValue,
  slotIndex: number,
  member: TeamMemberSpecValue | null
) => {
  const isDropActive = model.hoverDropSlot === slotIndex;

  const isDragging = DragSource.match(model.dragSource, {
    DexCard: () => false,
    None: () => false,
    TeamSlot: (src) => src.slotIndex === slotIndex,
  });

  const isDimmed =
    model.highlightedSlug !== null &&
    (member === null || member.slug !== model.highlightedSlug);

  const isSpotlight =
    model.highlightedSlug !== null &&
    member !== null &&
    member.slug === model.highlightedSlug;

  const draggedSlug = resolveDraggedSlug(model);

  const previewCard =
    isDropActive && draggedSlug !== null && draggedSlug !== member?.slug
      ? getPokemonForGame(game.slug, draggedSlug)
      : undefined;

  return { isDimmed, isDragging, isDropActive, isSpotlight, previewCard };
};

export const slotCardView = (
  h: PlannerHtml,
  game: GameSummaryValue,
  model: PlannerModelValue,
  slotIndex: number,
  member: TeamMemberSpecValue | null
) => {
  const card =
    member === null ? undefined : getPokemonForGame(game.slug, member.slug);

  const flags = computeSlotFlags(game, model, slotIndex, member);

  const baseBuilder = h.li
    .key(`slot-${slotIndex}`)
    .attrs({
      "aria-label":
        card === undefined
          ? `Empty team slot ${slotIndex + 1}`
          : `Team slot ${slotIndex + 1}: ${card.name}`,
      "data-dimmed": flags.isDimmed ? "true" : "false",
      "data-dragging": flags.isDragging ? "true" : "false",
      "data-drop-active": flags.isDropActive ? "true" : "false",
      "data-slot-index": String(slotIndex),
      "data-spotlight": flags.isSpotlight ? "true" : "false",
    })
    .class(
      "poketeam-slot flex min-h-44 flex-col justify-between rounded-xl p-2.5",
      card === undefined
        ? "border-2 border-dashed border-rule-strong/70 bg-surface/60 hover:border-rule-strong"
        : "border border-transparent bg-surface shadow-[var(--shadow-card)]"
    )
    .dropTarget({
      accepts: [DEX_DRAG_MIME, SLOT_DRAG_MIME],
      dropEffect: "move",
    })
    .on("dragenter", PlannerMessage.EnteredSlotDropTarget({ slotIndex }))
    .on("dragleave", PlannerMessage.LeftSlotDropTarget({ slotIndex }))
    .on("drop", ({ data }) => parseSlotDropMessage(data, slotIndex));

  if (member === null || card === undefined) {
    return baseBuilder.children(
      emptySlotContent(h, slotIndex, flags.isDropActive, flags.previewCard)
    );
  }

  const primaryType = member.teraType ?? card.types[0] ?? "normal";

  return baseBuilder
    .draggable(
      { [SLOT_DRAG_MIME]: String(slotIndex) },
      { effectAllowed: "move" }
    )
    .on("dragstart", PlannerMessage.StartedSlotDrag({ slotIndex }))
    .on("dragend", PlannerMessage.EndedDrag())
    .children(
      swapPreviewBanner(h, flags.previewCard),
      slotHeaderBar(h, card, slotIndex),
      slotSpriteBody(h, card, member, slotIndex, primaryType),
      slotTypePills(h, card, member.teraType),
      model.togglesVisible
        ? slotTogglesRow(h, game, card, member, slotIndex)
        : false,
      model.openTeraSlot === slotIndex
        ? teraPopoverView(h, game, slotIndex, member.teraType)
        : false
    );
};
