import {
  EVOLUTION_STAGES,
  EXPERIENCE_GROUPS,
  formatHmLabel,
  getTypeChartForGeneration,
  POKEMON_COLORS,
} from "@poketeam/core/domain";
import type {
  EvolutionStageValue,
  GameSummaryValue,
  PokemonTagFilterValue,
} from "@poketeam/core/domain";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

import { PlannerMessage } from "../client/planner/message.js";
import type { PlannerMessageValue } from "../client/planner/message.js";
import type { PlannerModelValue } from "../client/planner/model.js";
import { closeIcon, searchIcon, slidersIcon } from "./ui/icons.js";
import { Toggle } from "./ui/toggle.js";
import {
  capitalizeLabel,
  toRoman,
  typeColorVar,
  typeInkVar,
} from "./ui/type-badge.js";

type PlannerHtml = Html.H<PlannerMessageValue>;

const stageLabels: Readonly<Record<EvolutionStageValue, string>> = {
  fe: "Fully evolved",
  mega: "Mega",
  nfe: "Not fully evolved",
};

const tagLabels: readonly (readonly [PokemonTagFilterValue, string])[] = [
  ["nonlegendary", "Non-legendary"],
  ["sublegendary", "Sub-legendary"],
  ["legendary", "Legendary"],
  ["mythical", "Mythical"],
];

const countActiveFilters = (model: PlannerModelValue): number =>
  (model.query.trim().length > 0 ? 1 : 0) +
  model.includeTypes.length +
  model.excludeTypes.length +
  model.evolutionStages.length +
  model.generations.length +
  model.versions.length +
  model.tags.length +
  model.colors.length +
  model.experienceGroups.length +
  model.silhouettes.length +
  model.hms.length +
  (model.includeMiscForms ? 1 : 0);

const activeFilterChips = (
  h: PlannerHtml,
  game: GameSummaryValue,
  model: PlannerModelValue
): readonly View.Input<PlannerMessageValue>[] => {
  const chips: View.Input<PlannerMessageValue>[] = [];

  const chip = (
    key: string,
    label: string,
    msg: PlannerMessageValue,
    style?: Readonly<Record<string, string>>
  ) =>
    h.button
      .key(key)
      .attr("type", "button")
      .attr("aria-label", `Remove ${label} filter`)
      .class(
        "poketeam-control inline-flex h-7 cursor-pointer items-center gap-1 rounded-full bg-brand-soft px-2.5 text-xs font-semibold text-brand-soft-foreground hover:opacity-90"
      )
      .style(style ?? {})
      .on("click", msg)
      .children(label, closeIcon(h, "h-3 w-3"));

  for (const typeName of model.includeTypes) {
    chips.push(
      chip(
        `chip-inc-${typeName}`,
        capitalizeLabel(typeName),
        PlannerMessage.ToggledIncludeTypeFilter({ typeName }),
        {
          backgroundColor: typeColorVar(typeName),
          color: typeInkVar(typeName),
        }
      )
    );
  }

  for (const typeName of model.excludeTypes) {
    chips.push(
      chip(
        `chip-exc-${typeName}`,
        `Not ${capitalizeLabel(typeName)}`,
        PlannerMessage.ToggledExcludeTypeFilter({ typeName })
      )
    );
  }

  for (const stage of model.evolutionStages) {
    chips.push(
      chip(
        `chip-evo-${stage}`,
        stageLabels[stage],
        PlannerMessage.ToggledEvolutionFilter({ stage })
      )
    );
  }

  for (const generation of model.generations) {
    chips.push(
      chip(
        `chip-gen-${generation}`,
        `Gen ${toRoman(generation)}`,
        PlannerMessage.ToggledGenerationFilter({ generation })
      )
    );
  }

  for (const version of model.versions) {
    const versionName =
      game.versions.find((v) => v.slug === version)?.name ??
      (version === "both" ? "All versions" : "Transfer-only");

    chips.push(
      chip(
        `chip-ver-${version}`,
        versionName,
        PlannerMessage.ToggledVersionFilter({ version })
      )
    );
  }

  for (const tag of model.tags) {
    const label =
      tag === "gmax"
        ? "Gigantamax"
        : (tagLabels.find(([k]) => k === tag)?.[1] ?? tag);

    chips.push(
      chip(`chip-tag-${tag}`, label, PlannerMessage.ToggledTagFilter({ tag }))
    );
  }

  for (const color of model.colors) {
    chips.push(
      chip(
        `chip-col-${color}`,
        capitalizeLabel(color),
        PlannerMessage.ToggledColorFilter({ color })
      )
    );
  }

  for (const group of model.experienceGroups) {
    chips.push(
      chip(
        `chip-exp-${group}`,
        group,
        PlannerMessage.ToggledExperienceFilter({ group })
      )
    );
  }

  for (const silhouette of model.silhouettes) {
    chips.push(
      chip(
        `chip-sil-${silhouette}`,
        `Shape ${silhouette}`,
        PlannerMessage.ToggledSilhouetteFilter({ silhouette })
      )
    );
  }

  for (const hm of model.hms) {
    chips.push(
      chip(
        `chip-hm-${hm}`,
        formatHmLabel(hm),
        PlannerMessage.ToggledHmFilter({ hm })
      )
    );
  }

  if (model.includeMiscForms) {
    chips.push(
      chip("chip-misc", "Misc. forms", PlannerMessage.ToggledMiscForms())
    );
  }

  return chips;
};

const filterGroup = (
  h: PlannerHtml,
  title: string,
  children: readonly View.Input<PlannerMessageValue>[]
) =>
  h.fieldset
    .key(title)
    .class("flex flex-col gap-2 border-0 p-0")
    .children(
      h.legend
        .class("mb-2 text-xs font-bold text-secondary-foreground")
        .children(title),
      h.div.class("flex flex-wrap gap-1.5").children(...children)
    );

export const filtersView = (
  h: PlannerHtml,
  game: GameSummaryValue,
  model: PlannerModelValue,
  shownCount: number
) => {
  const chart = getTypeChartForGeneration(game.gen);
  const activeCount = countActiveFilters(model);

  const nonQueryActiveCount =
    activeCount - (model.query.trim().length > 0 ? 1 : 0);

  const gens: number[] = [];

  for (let gen = 1; gen <= game.gen; gen += 1) {
    gens.push(gen);
  }

  const silhouettes: number[] = [];

  for (let silhouette = 1; silhouette <= 14; silhouette += 1) {
    silhouettes.push(silhouette);
  }

  const availableStages = game.mega
    ? EVOLUTION_STAGES
    : (["nfe", "fe"] as const);

  return h.section
    .attr("aria-label", "Filter Pokédex options")
    .class(
      "mx-auto mt-6 flex w-full max-w-[1440px] flex-col gap-3 px-4 sm:px-6"
    )
    .children(
      h.div
        .class(
          "flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-surface p-3 shadow-[var(--shadow-card)]"
        )
        .children(
          h.div.class("relative flex min-w-56 flex-1 items-center").children(
            h.label
              .attrs({ class: "sr-only", for: "pokemon-search" })
              .children("Search Pokémon"),
            h.span
              .class(
                "pointer-events-none absolute left-3.5 inline-flex text-muted-foreground"
              )
              .children(searchIcon(h, "h-4 w-4")),
            h.input
              .attrs({
                class:
                  "h-10 w-full rounded-full border border-rule bg-surface-elevated/60 pr-10 pl-10 text-sm text-foreground placeholder:text-muted-foreground hover:border-rule-strong",
                id: "pokemon-search",
                placeholder: "Search Pokémon",
                type: "search",
              })
              .value(model.query)
              .on("input", ({ value }) =>
                PlannerMessage.UpdatedQuery({ value })
              ),
            model.query.length === 0
              ? h.kbd
                  .attr("aria-hidden", "true")
                  .class(
                    "pointer-events-none absolute right-3 hidden h-5 min-w-5 items-center justify-center rounded-md border border-rule bg-surface px-1.5 font-mono text-[11px] font-semibold text-muted-foreground sm:inline-flex"
                  )
                  .children("/")
              : false
          ),
          h.div.class("flex flex-wrap items-center gap-2").children(
            h.span
              .attrs({ "aria-live": "polite", role: "status" })
              .class(
                "px-2 font-mono text-xs font-semibold tabular-nums text-muted-foreground"
              )
              .children(`${shownCount} available`),
            Toggle(h, {
              onToggle: () => PlannerMessage.ToggledFiltersDrawer(),
              props: { pressed: model.filtersOpen },
            }).children(
              slidersIcon(h, "h-3.5 w-3.5"),
              "Filters",
              activeCount > 0
                ? h.span
                    .class(
                      "inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-cobalt px-1.5 font-mono text-[11px] font-semibold tabular-nums text-on-cobalt"
                    )
                    .children(String(activeCount))
                : false
            ),
            Toggle(h, {
              onToggle: () => PlannerMessage.ToggledMiscForms(),
              props: { pressed: model.includeMiscForms },
            }).children("Misc. forms"),
            activeCount > 0
              ? h.button
                  .attr("type", "button")
                  .class(
                    "poketeam-control inline-flex h-9 cursor-pointer items-center rounded-full border border-rule bg-surface px-3.5 text-[13px] font-semibold text-accent-text hover:border-accent/40 hover:bg-accent-soft"
                  )
                  .on("click", PlannerMessage.ClearedFilters())
                  .children("Reset")
              : false
          )
        ),
      !model.filtersOpen && nonQueryActiveCount > 0
        ? h.div
            .attr("aria-label", "Active filters")
            .class("flex flex-wrap items-center gap-1.5 px-1")
            .children(...activeFilterChips(h, game, model))
        : false,
      model.filtersOpen
        ? h.div
            .class(
              "grid grid-cols-1 gap-6 rounded-2xl bg-surface p-5 shadow-[var(--shadow-card)] md:grid-cols-2"
            )
            .children(
              filterGroup(
                h,
                "Include types",
                chart.orderedTypes.map((typeName) => {
                  const active = model.includeTypes.includes(typeName);

                  return Toggle(h, {
                    class: "h-7 gap-1.5 px-2.5 text-xs",
                    element: h.button.key(`inc-${typeName}`),
                    onToggle: () =>
                      PlannerMessage.ToggledIncludeTypeFilter({ typeName }),
                    props: { pressed: active },
                  })
                    .style(
                      active
                        ? {
                            backgroundColor: typeColorVar(typeName),
                            borderColor: typeColorVar(typeName),
                            color: typeInkVar(typeName),
                          }
                        : {}
                    )
                    .children(
                      active
                        ? false
                        : h.span
                            .attr("aria-hidden", "true")
                            .class("h-2 w-2 shrink-0 rounded-full")
                            .style({ backgroundColor: typeColorVar(typeName) }),
                      capitalizeLabel(typeName)
                    );
                })
              ),
              filterGroup(
                h,
                "Exclude types",
                chart.orderedTypes.map((typeName) => {
                  const active = model.excludeTypes.includes(typeName);

                  return Toggle(h, {
                    class:
                      "h-7 gap-1.5 px-2.5 text-xs data-[pressed]:border-negative data-[pressed]:bg-negative-soft data-[pressed]:text-on-negative-soft data-[pressed]:line-through",
                    element: h.button.key(`exc-${typeName}`),
                    onToggle: () =>
                      PlannerMessage.ToggledExcludeTypeFilter({ typeName }),
                    props: { pressed: active },
                  }).children(
                    h.span
                      .attr("aria-hidden", "true")
                      .class("h-2 w-2 shrink-0 rounded-full")
                      .style({ backgroundColor: typeColorVar(typeName) }),
                    capitalizeLabel(typeName)
                  );
                })
              ),
              filterGroup(
                h,
                "Evolution stage",
                availableStages.map((stage) =>
                  Toggle(h, {
                    class: "h-7 px-3 text-xs",
                    element: h.button.key(`evo-${stage}`),
                    onToggle: () =>
                      PlannerMessage.ToggledEvolutionFilter({ stage }),
                    props: { pressed: model.evolutionStages.includes(stage) },
                  }).children(stageLabels[stage])
                )
              ),
              filterGroup(
                h,
                "Generation",
                gens.map((generation) =>
                  Toggle(h, {
                    class: "h-7 px-2.5 font-mono text-xs",
                    element: h.button.key(`gen-${generation}`),
                    onToggle: () =>
                      PlannerMessage.ToggledGenerationFilter({ generation }),
                    props: { pressed: model.generations.includes(generation) },
                  }).children(`Gen ${toRoman(generation)}`)
                )
              ),
              game.versions.length > 0
                ? filterGroup(h, "Version exclusivity", [
                    Toggle(h, {
                      class: "h-7 px-3 text-xs",
                      element: h.button.key("ver-both"),
                      onToggle: () =>
                        PlannerMessage.ToggledVersionFilter({
                          version: "both",
                        }),
                      props: { pressed: model.versions.includes("both") },
                    }).children(
                      game.versions.length > 2
                        ? "All versions"
                        : "Both versions"
                    ),
                    ...game.versions.map((version) =>
                      Toggle(h, {
                        class: "h-7 px-3 text-xs",
                        element: h.button.key(`ver-${version.slug}`),
                        onToggle: () =>
                          PlannerMessage.ToggledVersionFilter({
                            version: version.slug,
                          }),
                        props: {
                          pressed: model.versions.includes(version.slug),
                        },
                      }).children(version.name)
                    ),
                    game.transfer
                      ? Toggle(h, {
                          class: "h-7 px-3 text-xs",
                          element: h.button.key("ver-transfer"),
                          onToggle: () =>
                            PlannerMessage.ToggledVersionFilter({
                              version: `transfer_${game.slug}`,
                            }),
                          props: {
                            pressed: model.versions.includes(
                              `transfer_${game.slug}`
                            ),
                          },
                        }).children("Transfer-only")
                      : false,
                  ])
                : false,
              filterGroup(h, "Category", [
                ...tagLabels.map(([tag, label]) =>
                  Toggle(h, {
                    class: "h-7 px-3 text-xs",
                    element: h.button.key(`tag-${tag}`),
                    onToggle: () => PlannerMessage.ToggledTagFilter({ tag }),
                    props: { pressed: model.tags.includes(tag) },
                  }).children(label)
                ),
                game.gmax
                  ? Toggle(h, {
                      class: "h-7 px-3 text-xs",
                      element: h.button.key("tag-gmax"),
                      onToggle: () =>
                        PlannerMessage.ToggledTagFilter({ tag: "gmax" }),
                      props: { pressed: model.tags.includes("gmax") },
                    }).children("Gigantamax")
                  : false,
              ]),
              filterGroup(
                h,
                "Color",
                POKEMON_COLORS.map((color) =>
                  Toggle(h, {
                    class: "h-7 px-2.5 text-xs",
                    element: h.button.key(`col-${color}`),
                    onToggle: () =>
                      PlannerMessage.ToggledColorFilter({ color }),
                    props: { pressed: model.colors.includes(color) },
                  }).children(capitalizeLabel(color))
                )
              ),
              filterGroup(
                h,
                "Experience group",
                EXPERIENCE_GROUPS.map((group) =>
                  Toggle(h, {
                    class: "h-7 px-2.5 text-xs",
                    element: h.button.key(`exp-${group}`),
                    onToggle: () =>
                      PlannerMessage.ToggledExperienceFilter({ group }),
                    props: { pressed: model.experienceGroups.includes(group) },
                  }).children(group)
                )
              ),
              filterGroup(
                h,
                "Body silhouette",
                silhouettes.map((silhouette) =>
                  Toggle(h, {
                    class: "h-8 w-8 rounded-xl p-1",
                    element: h.button
                      .key(`silhouette-${silhouette}`)
                      .attr("aria-label", `Body silhouette ${silhouette}`),
                    onToggle: () =>
                      PlannerMessage.ToggledSilhouetteFilter({ silhouette }),
                    props: { pressed: model.silhouettes.includes(silhouette) },
                  }).children(
                    h.img.attrs({
                      alt: `Silhouette ${silhouette}`,
                      class: "h-5 w-5 object-contain dark:invert",
                      decoding: "async",
                      height: "20",
                      loading: "lazy",
                      src: `/img/shape/${silhouette}.png`,
                      width: "20",
                    })
                  )
                )
              ),
              game.hms.length > 0
                ? filterGroup(
                    h,
                    "Can learn hidden moves",
                    game.hms.map((hm) =>
                      Toggle(h, {
                        class: "h-7 px-2.5 text-xs",
                        element: h.button.key(`hm-${hm}`),
                        onToggle: () => PlannerMessage.ToggledHmFilter({ hm }),
                        props: { pressed: model.hms.includes(hm) },
                      }).children(formatHmLabel(hm))
                    )
                  )
                : false
            )
        : false
    );
};
