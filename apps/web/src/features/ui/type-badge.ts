import type { PokemonTypeNameValue } from "@poketeam/core/planner-client";
import type { Html } from "effect/ui/html";

export const typeColorVar = (typeName: PokemonTypeNameValue): string =>
  `var(--type-${typeName})`;

export const typeInkVar = (typeName: PokemonTypeNameValue): string =>
  `var(--type-${typeName}-ink)`;

export const capitalizeLabel = (value: string): string =>
  `${value.charAt(0).toUpperCase()}${value.slice(1)}`;

export const toRoman = (num: number): string => {
  const table: readonly (readonly [number, string])[] = [
    [10, "X"],
    [9, "IX"],
    [5, "V"],
    [4, "IV"],
    [1, "I"],
  ];

  let remaining = num;
  let out = "";

  for (const [value, symbol] of table) {
    while (remaining >= value) {
      remaining -= value;
      out += symbol;
    }
  }

  return out;
};

export const typePill = <Msg>(
  h: Html.H<Msg>,
  typeName: PokemonTypeNameValue,
  compact = false
) =>
  h.span
    .key(typeName)
    .class(
      "inline-flex items-center justify-center rounded-full font-semibold leading-none tracking-[0.01em]",
      compact ? "px-2.5 py-1 text-[11px]" : "px-3 py-1 text-xs"
    )
    .style({
      backgroundColor: typeColorVar(typeName),
      color: typeInkVar(typeName),
    })
    .children(capitalizeLabel(typeName));
