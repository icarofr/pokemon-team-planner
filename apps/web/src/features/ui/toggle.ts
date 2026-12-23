import type { Html } from "effect/ui/html";
import { Toggle as KitToggle } from "effect/ui/kit";

import { cn } from "#lib/cn";

const base =
  "poketeam-control inline-flex h-9 min-w-9 shrink-0 items-center justify-center gap-1.5 rounded-full border border-rule " +
  "bg-surface px-3.5 text-[13px] font-semibold whitespace-nowrap text-secondary-foreground select-none cursor-pointer " +
  "hover:border-rule-strong hover:bg-surface-elevated hover:text-foreground " +
  "data-[pressed]:border-cobalt data-[pressed]:bg-brand-soft data-[pressed]:text-brand-soft-foreground " +
  "data-[disabled]:cursor-not-allowed data-[disabled]:opacity-40";

type ButtonBuilder<Msg> = ReturnType<Html.H<Msg>["button"]["ref"]>;

interface ToggleOptions<Msg> {
  readonly class?: string | undefined;
  readonly element?: ButtonBuilder<Msg> | undefined;
  readonly onToggle?:
    | ((event: { readonly pressed: boolean }) => NoInfer<Msg> | undefined)
    | undefined;
  readonly props: {
    readonly disabled?: boolean | undefined;
    readonly pressed: boolean;
  };
}

export const Toggle = <Msg>(
  h: { readonly button: ButtonBuilder<Msg> },
  options: ToggleOptions<Msg>
) =>
  KitToggle<Msg>(h, {
    element: options.element,
    onToggle: options.onToggle,
    props: options.props,
  }).class(cn(base, options.class));
