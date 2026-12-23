import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

const svgIcon = <Msg>(
  h: Html.H<Msg>,
  className: string,
  children: readonly View.Input<Msg>[]
) =>
  h.svg
    .attrs({
      "aria-hidden": "true",
      class: className,
      fill: "none",
      stroke: "currentColor",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "stroke-width": "1.75",
      viewBox: "0 0 24 24",
    })
    .children(...children);

export const pokeballCrest = <Msg>(h: Html.H<Msg>, className = "h-6 w-6") =>
  h.svg
    .attrs({
      "aria-hidden": "true",
      class: className,
      fill: "none",
      viewBox: "0 0 24 24",
    })
    .children(
      h.circle.attrs({
        cx: "12",
        cy: "12",
        fill: "#ffffff",
        r: "10",
      }),
      h.path.attrs({
        d: "M2.3 11.2a9.8 9.8 0 0 1 19.4 0H15.8a3.9 3.9 0 0 0-7.6 0H2.3Z",
        fill: "#141c2b",
        opacity: "0.18",
      }),
      h.path.attrs({
        d: "M2.1 12h6.1m7.6 0h6.1",
        stroke: "var(--rail-bg)",
        "stroke-width": "2.2",
      }),
      h.circle.attrs({
        cx: "12",
        cy: "12",
        fill: "#ffffff",
        r: "3.4",
        stroke: "var(--rail-bg)",
        "stroke-width": "2.2",
      }),
      h.circle.attrs({
        cx: "12",
        cy: "12",
        fill: "var(--rail-bg)",
        r: "1.25",
      })
    );

export const pokeballMark = <Msg>(h: Html.H<Msg>, className = "h-5 w-5") =>
  svgIcon(h, className, [
    h.circle.attrs({ cx: "12", cy: "12", r: "9" }),
    h.path.attrs({ d: "M3 12h6m6 0h6" }),
    h.circle.attrs({ cx: "12", cy: "12", r: "3" }),
  ]);

export const searchIcon = <Msg>(h: Html.H<Msg>, className = "h-4 w-4") =>
  svgIcon(h, className, [
    h.circle.attrs({ cx: "11", cy: "11", r: "7" }),
    h.path.attrs({ d: "m20 20-3.5-3.5" }),
  ]);

export const slidersIcon = <Msg>(h: Html.H<Msg>, className = "h-4 w-4") =>
  svgIcon(h, className, [
    h.path.attrs({ d: "M4 6h16M4 12h16M4 18h16" }),
    h.circle.attrs({ cx: "9", cy: "6", fill: "var(--surface)", r: "2" }),
    h.circle.attrs({ cx: "15", cy: "12", fill: "var(--surface)", r: "2" }),
    h.circle.attrs({ cx: "11", cy: "18", fill: "var(--surface)", r: "2" }),
  ]);

export const shuffleIcon = <Msg>(h: Html.H<Msg>, className = "h-4 w-4") =>
  svgIcon(h, className, [
    h.path.attrs({ d: "M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5" }),
  ]);

export const linkIcon = <Msg>(h: Html.H<Msg>, className = "h-4 w-4") =>
  svgIcon(h, className, [
    h.path.attrs({
      d: "M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71",
    }),
    h.path.attrs({
      d: "M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71",
    }),
  ]);

export const vaultIcon = <Msg>(h: Html.H<Msg>, className = "h-4 w-4") =>
  svgIcon(h, className, [
    h.rect.attrs({ height: "16", rx: "2.5", width: "18", x: "3", y: "4" }),
    h.path.attrs({ d: "M3 10h18M10 14h4" }),
  ]);

export const closeIcon = <Msg>(h: Html.H<Msg>, className = "h-4 w-4") =>
  svgIcon(h, className, [h.path.attrs({ d: "M18 6 6 18M6 6l12 12" })]);

export const chevronLeftIcon = <Msg>(
  h: Html.H<Msg>,
  className = "h-3.5 w-3.5"
) => svgIcon(h, className, [h.path.attrs({ d: "m15 18-6-6 6-6" })]);

export const chevronRightIcon = <Msg>(
  h: Html.H<Msg>,
  className = "h-3.5 w-3.5"
) => svgIcon(h, className, [h.path.attrs({ d: "m9 18 6-6-6-6" })]);

export const sparkleIcon = <Msg>(h: Html.H<Msg>, className = "h-3.5 w-3.5") =>
  svgIcon(h, className, [
    h.path.attrs({
      d: "M12 3l1.9 5.6L19.5 10.5l-5.6 1.9L12 18l-1.9-5.6-5.6-1.9 5.6-1.9L12 3Z",
    }),
  ]);

export const genderMaleIcon = <Msg>(
  h: Html.H<Msg>,
  className = "h-3.5 w-3.5"
) =>
  svgIcon(h, className, [
    h.circle.attrs({ cx: "10", cy: "14", r: "5" }),
    h.path.attrs({ d: "M19 5l-5.4 5.4M15 5h4v4" }),
  ]);

export const genderFemaleIcon = <Msg>(
  h: Html.H<Msg>,
  className = "h-3.5 w-3.5"
) =>
  svgIcon(h, className, [
    h.circle.attrs({ cx: "12", cy: "9", r: "5" }),
    h.path.attrs({ d: "M12 14v7M9 18h6" }),
  ]);

export const teraPrismIcon = <Msg>(h: Html.H<Msg>, className = "h-3.5 w-3.5") =>
  svgIcon(h, className, [
    h.path.attrs({ d: "M12 3 4 9l8 12 8-12-8-6Z" }),
    h.path.attrs({ d: "M4 9h16M12 3v18" }),
  ]);

export const checkIcon = <Msg>(h: Html.H<Msg>, className = "h-3.5 w-3.5") =>
  svgIcon(h, className, [h.path.attrs({ d: "m5 12 5 5L20 7" })]);

export const trashIcon = <Msg>(h: Html.H<Msg>, className = "h-4 w-4") =>
  svgIcon(h, className, [
    h.path.attrs({
      d: "M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3",
    }),
  ]);

export const shieldAlertIcon = <Msg>(h: Html.H<Msg>, className = "h-4 w-4") =>
  svgIcon(h, className, [
    h.path.attrs({
      d: "M12 3 5 6v6c0 4.5 3 7.8 7 9 4-1.2 7-4.5 7-9V6l-7-3Z",
    }),
    h.path.attrs({ d: "M12 9v4M12 16.5h.01" }),
  ]);
