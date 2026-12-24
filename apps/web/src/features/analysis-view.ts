import {
  formatSpritePath,
  getPokemonForGame,
} from "@poketeam/core/planner-client";
import type {
  GameSummaryValue,
  PokemonTypeNameValue,
  TeamMemberSpecValue,
  TypeTallyValue,
} from "@poketeam/core/planner-client";
import { Match } from "effect";
import type { Html } from "effect/ui/html";

import { selectTeamAnalysis } from "../client/planner/derived.js";
import { PlannerMessage } from "../client/planner/message.js";
import type { PlannerMessageValue } from "../client/planner/message.js";
import { compactMembersFromSlots } from "../client/planner/model.js";
import type { PlannerModelValue } from "../client/planner/model.js";
import { checkIcon, shieldAlertIcon } from "./ui/icons.js";
import { capitalizeLabel, typeColorVar, typeInkVar } from "./ui/type-badge.js";

type PlannerHtml = Html.H<PlannerMessageValue>;

type MatchupKind = "weak" | "resist" | "immune" | "coverage";

interface MemberSpriteLookup {
  readonly name: string;
  readonly spriteSrc: string;
}

const buildSpriteLookup = (
  gameSlug: string,
  members: readonly TeamMemberSpecValue[]
): ReadonlyMap<string, MemberSpriteLookup> => {
  const out = new Map<string, MemberSpriteLookup>();

  for (const member of members) {
    const card = getPokemonForGame(gameSlug, member.slug);

    if (card !== undefined) {
      out.set(member.slug, {
        name: card.name,
        spriteSrc: formatSpritePath({
          baseId: card.baseId,
          female: member.female,
          formId: card.formId,
          genders: card.genders,
          gmax: card.isGigantamaxVariant,
          shiny: member.shiny,
        }),
      });
    }
  }

  return out;
};

const chipRingClass = Match.type<MatchupKind>().pipe(
  Match.when("weak", () => "bg-negative-soft ring-1 ring-negative/70"),
  Match.when("immune", () => "bg-immune-soft ring-1 ring-immune/70"),
  Match.orElse(() => "bg-positive-soft ring-1 ring-positive/65")
);

const chipBadgeClass = Match.type<MatchupKind>().pipe(
  Match.when("weak", () => "bg-chip-weak text-chip-ink"),
  Match.when("immune", () => "bg-chip-immune text-chip-ink"),
  Match.orElse(() => "bg-chip-positive text-chip-ink")
);

const chipSymbol = Match.type<MatchupKind>().pipe(
  Match.when("weak", () => "−"),
  Match.when("immune", () => "0"),
  Match.orElse(() => "+")
);

const kindLabel = Match.type<MatchupKind>().pipe(
  Match.when("weak", () => "weak"),
  Match.when("immune", () => "immune"),
  Match.when("resist", () => "resists"),
  Match.orElse(() => "super-effective STAB")
);

const defenseNetClass = (net: number): string => {
  if (net < 0) {
    return "text-negative";
  }

  if (net > 0) {
    return "text-positive";
  }

  return "text-muted-foreground";
};

const meterFillClass = (score: number): string => {
  if (score >= 70) {
    return "bg-positive";
  }

  if (score >= 40) {
    return "bg-cobalt";
  }

  return "bg-warning";
};

const memberChip = (
  h: PlannerHtml,
  slug: string,
  typeName: PokemonTypeNameValue,
  kind: MatchupKind,
  sprites: ReadonlyMap<string, MemberSpriteLookup>,
  index: number
) => {
  const info = sprites.get(slug);
  const label = info?.name ?? slug;
  const typeLabel = capitalizeLabel(typeName);

  return h.button
    .key(`${kind}-${slug}-${index}`)
    .attr("type", "button")
    .attr("aria-label", `${label}: ${kindLabel(kind)} vs ${typeLabel}`)
    .attr("title", `${label} (${kindLabel(kind)} vs ${typeLabel})`)
    .class(
      "poketeam-control relative inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full",
      chipRingClass(kind)
    )
    .on("pointerenter", PlannerMessage.HighlightedMember({ slug }))
    .on("pointerleave", PlannerMessage.ClearedHighlight())
    .on("focus", PlannerMessage.HighlightedMember({ slug }))
    .on("blur", PlannerMessage.ClearedHighlight())
    .children(
      info === undefined
        ? h.span.class("font-mono text-xs font-bold").children(chipSymbol(kind))
        : h.img.attrs({
            alt: "",
            class: "h-7 w-7 object-contain",
            decoding: "async",
            height: "28",
            loading: "lazy",
            src: info.spriteSrc,
            width: "28",
          }),
      h.span
        .attr("aria-hidden", "true")
        .class(
          "absolute -right-1 -bottom-0.5 inline-flex h-4 w-4 items-center justify-center rounded-full font-mono text-[11px] font-bold leading-none",
          chipBadgeClass(kind)
        )
        .children(chipSymbol(kind))
    );
};

const matchupRow = (
  h: PlannerHtml,
  tally: TypeTallyValue,
  sprites: ReadonlyMap<string, MemberSpriteLookup>
) => {
  const hasDefense =
    tally.weakSlugs.length > 0 ||
    tally.immuneSlugs.length > 0 ||
    tally.resistSlugs.length > 0;

  let rowTone = "";

  if (tally.defenseWarning) {
    rowTone = "bg-negative-soft/45";
  } else if (tally.offenseWarning) {
    rowTone = "bg-warning-soft/45";
  }

  return h.li
    .key(`row-${tally.type}`)
    .class(
      "grid grid-cols-[68px_1fr_84px] items-center gap-2 rounded-lg px-1.5 py-2 sm:grid-cols-[78px_1fr_132px] sm:gap-3 sm:px-2",
      rowTone
    )
    .children(
      h.div.class("flex items-center").children(
        h.span
          .class(
            "inline-flex w-[64px] items-center justify-center rounded-full px-1.5 py-1 text-[11px] font-semibold leading-none sm:w-[74px] sm:px-2"
          )
          .style({
            backgroundColor: typeColorVar(tally.type),
            color: typeInkVar(tally.type),
          })
          .children(capitalizeLabel(tally.type))
      ),
      h.div
        .class("flex min-w-0 items-center gap-2.5")
        .children(
          h.span
            .class(
              "w-6 shrink-0 text-right font-mono text-xs font-bold tabular-nums",
              defenseNetClass(tally.defenseNet)
            )
            .children(
              tally.defenseNet > 0
                ? `+${tally.defenseNet}`
                : String(tally.defenseNet)
            ),
          hasDefense
            ? h.div
                .class("flex flex-wrap items-center gap-2")
                .children(
                  ...tally.weakSlugs.map((slug, idx) =>
                    memberChip(h, slug, tally.type, "weak", sprites, idx)
                  ),
                  ...tally.immuneSlugs.map((slug, idx) =>
                    memberChip(h, slug, tally.type, "immune", sprites, idx)
                  ),
                  ...tally.resistSlugs.map((slug, idx) =>
                    memberChip(h, slug, tally.type, "resist", sprites, idx)
                  )
                )
            : h.span
                .class("font-mono text-xs text-muted-foreground")
                .children("Neutral")
        ),
      h.div
        .class(
          "flex w-[84px] items-center justify-end gap-1.5 border-l border-rule pl-2 sm:w-[132px] sm:gap-2 sm:pl-3"
        )
        .children(
          tally.coverageSlugs.length > 0
            ? h.div
                .class("flex items-center gap-2")
                .children(
                  ...tally.coverageSlugs
                    .slice(0, 2)
                    .map((slug, idx) =>
                      memberChip(h, slug, tally.type, "coverage", sprites, idx)
                    ),
                  tally.coverageSlugs.length > 2
                    ? h.span
                        .class(
                          "font-mono text-xs font-semibold tabular-nums text-positive"
                        )
                        .children(`+${tally.coverageSlugs.length - 2}`)
                    : false
                )
            : h.span
                .class(
                  "font-mono text-xs font-semibold",
                  tally.offenseWarning
                    ? "text-warning"
                    : "text-muted-foreground"
                )
                .children(tally.offenseWarning ? "Gap" : "—")
        )
    );
};

const splitIntoColumns = (
  tallies: readonly TypeTallyValue[],
  columnCount: number
): readonly (readonly TypeTallyValue[])[] => {
  const perCol = Math.ceil(tallies.length / columnCount);
  const cols: (readonly TypeTallyValue[])[] = [];

  for (let start = 0; start < tallies.length; start += perCol) {
    cols.push(tallies.slice(start, start + perCol));
  }

  return cols;
};

const defenseSummaryBanner = (
  h: PlannerHtml,
  memberCount: number,
  defensiveWarnings: readonly PokemonTypeNameValue[]
) => {
  if (memberCount === 0) {
    return h.span
      .class(
        "inline-flex items-center rounded-full bg-surface-elevated px-3 py-1 text-xs font-semibold text-muted-foreground"
      )
      .children("Pick Pokémon to see weaknesses & STAB coverage");
  }

  if (defensiveWarnings.length === 0) {
    return h.span
      .class(
        "inline-flex items-center gap-1.5 rounded-full bg-positive-soft px-3 py-1 text-xs font-semibold text-on-positive-soft"
      )
      .children(checkIcon(h, "h-3.5 w-3.5"), "Balanced defense");
  }

  return h.div.class("flex flex-wrap items-center gap-1.5").children(
    h.span
      .class(
        "inline-flex items-center gap-1 text-xs font-semibold text-negative"
      )
      .children(shieldAlertIcon(h, "h-3.5 w-3.5"), "Weak to:"),
    ...defensiveWarnings.map((typeName) =>
      h.span
        .key(`warn-${typeName}`)
        .class(
          "inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold leading-none"
        )
        .style({
          backgroundColor: typeColorVar(typeName),
          color: typeInkVar(typeName),
        })
        .children(capitalizeLabel(typeName))
    )
  );
};

export const analysisView = (
  h: PlannerHtml,
  game: GameSummaryValue,
  model: PlannerModelValue
) => {
  if (!model.analysisOpen) {
    return false;
  }

  const members = compactMembersFromSlots(model.slots);
  const analysis = selectTeamAnalysis(game.slug, model.slots);

  if (analysis === undefined) {
    return false;
  }

  const sprites = buildSpriteLookup(game.slug, members);

  const [leftColumn = [], rightColumn = []] = splitIntoColumns(
    analysis.tallies,
    2
  );

  const columns = [
    { id: "left", tallies: leftColumn },
    { id: "right", tallies: rightColumn },
  ] as const;

  return h.section
    .attr("aria-label", "Team type and HM analysis")
    .class("mx-auto mt-6 w-full max-w-[1440px] px-4 sm:px-6")
    .children(
      h.div
        .class(
          "flex flex-col gap-5 rounded-2xl bg-surface p-3.5 shadow-[var(--shadow-card)] sm:p-5"
        )
        .children(
          h.div
            .class(
              "flex flex-wrap items-center justify-between gap-4 border-b border-rule pb-4"
            )
            .children(
              h.div.class("flex flex-wrap items-center gap-4").children(
                h.h2
                  .class(
                    "font-display text-lg font-bold tracking-[-0.015em] text-foreground"
                  )
                  .children("Type matchups"),
                h.div.class("flex items-center gap-2.5").children(
                  h.span
                    .class("text-xs font-semibold text-secondary-foreground")
                    .children("STAB coverage"),
                  h.div
                    .attr("aria-hidden", "true")
                    .class(
                      "h-2 w-24 overflow-hidden rounded-full bg-surface-elevated"
                    )
                    .children(
                      h.div
                        .class(
                          "poketeam-meter-fill h-full rounded-full",
                          meterFillClass(analysis.coverageScore)
                        )
                        .style({ width: `${analysis.coverageScore}%` })
                    ),
                  h.span
                    .class(
                      "font-mono text-xs font-semibold tabular-nums text-foreground"
                    )
                    .children(`${analysis.coverageScore}%`)
                ),
                defenseSummaryBanner(
                  h,
                  members.length,
                  analysis.defensiveWarnings
                )
              ),
              h.div
                .class(
                  "flex flex-wrap items-center gap-3 text-xs font-medium text-muted-foreground"
                )
                .children(
                  h.span
                    .class("inline-flex items-center gap-1 text-negative")
                    .children("− Weak"),
                  h.span
                    .class("inline-flex items-center gap-1 text-positive")
                    .children("+ Resist / STAB"),
                  h.span
                    .class("inline-flex items-center gap-1 text-immune")
                    .children("0 Immune")
                )
            ),
          h.div
            .class("grid grid-cols-1 gap-x-8 gap-y-6 lg:grid-cols-2")
            .children(
              ...columns.map((column) =>
                h.div
                  .key(column.id)
                  .class("flex flex-col")
                  .children(
                    h.div
                      .class(
                        "grid grid-cols-[68px_1fr_84px] items-center gap-2 border-b border-rule px-1.5 pb-2 text-xs font-bold text-secondary-foreground sm:grid-cols-[78px_1fr_132px] sm:gap-3 sm:px-2"
                      )
                      .children(
                        h.span("Type"),
                        h.span("Defense"),
                        h.span
                          .class("w-[84px] text-right sm:w-[132px]")
                          .children("STAB 2×")
                      ),
                    h.ol
                      .class("divide-y divide-rule")
                      .children(
                        ...column.tallies.map((tally) =>
                          matchupRow(h, tally, sprites)
                        )
                      )
                  )
              )
            ),
          analysis.hmCoverage.length > 0
            ? h.div
                .class("flex flex-col gap-2.5 border-t border-rule pt-4")
                .children(
                  h.h3
                    .class("text-xs font-bold text-secondary-foreground")
                    .children("Hidden moves"),
                  h.ul.class("flex flex-wrap gap-2").children(
                    ...analysis.hmCoverage.map((hm) =>
                      h.li
                        .key(hm.move)
                        .class(
                          "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold",
                          hm.coveredBy.length > 0
                            ? "bg-positive-soft text-on-positive-soft"
                            : "bg-surface-elevated text-muted-foreground"
                        )
                        .children(
                          hm.coveredBy.length > 0
                            ? checkIcon(h, "h-3.5 w-3.5")
                            : false,
                          hm.label,
                          h.span
                            .class("font-mono text-xs tabular-nums")
                            .children(String(hm.coveredBy.length))
                        )
                    )
                  )
                )
            : false
        )
    );
};
