import { getGameSummary } from "@poketeam/core/domain";
import { Effect, Schema } from "effect";
import { HtmlServer } from "effect/ui/html";
import effectUiAssetManifest from "virtual:planner-effect-ui-assets";

import { plannerCommandsLayer } from "../client/planner/command.js";
import { PlannerApp } from "../client/planner/component.js";
import {
  PlannerHandoff,
  plannerHandoffId,
  plannerRootId,
} from "../client/planner/model.js";
import type { PlannerPropsValue } from "../client/planner/model.js";

const encodeHandoff = Schema.encodeEffect(
  Schema.fromJsonString(PlannerHandoff)
);

const escapeJsonForScript = (json: string): string =>
  json.replaceAll("<", "\\u003c").replaceAll(">", "\\u003e");

const escapeHtmlAttr = (value: string): string =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");

export const renderPlannerHtml = Effect.fn("web.renderPlannerHtml")(
  function* renderPlannerHtml(props: PlannerPropsValue) {
    const rendered = yield* HtmlServer.renderToHtml(PlannerApp, props).pipe(
      Effect.provide(plannerCommandsLayer)
    );

    const handoffJson = yield* encodeHandoff({
      props,
      state: rendered.state,
    });

    const entryAssets = effectUiAssetManifest["planner-effect-ui"] ?? {
      entryScript: "/src/client/planner/entry.ts",
      modulePreloads: [],
      stylesheets: [],
    };

    const game =
      props.initialGameSlug === undefined
        ? undefined
        : getGameSummary(props.initialGameSlug);

    const title =
      game === undefined
        ? "Pokémon Team Planner"
        : `${game.name} — Pokémon Team Planner`;

    const styleLinks = entryAssets.stylesheets
      .map((href) => `<link rel="stylesheet" href="${escapeHtmlAttr(href)}">`)
      .join("\n    ");

    const preloadLinks = entryAssets.modulePreloads
      .map(
        (href) => `<link rel="modulepreload" href="${escapeHtmlAttr(href)}">`
      )
      .join("\n    ");

    return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="description" content="Build a six-Pokémon playthrough team with drag-and-drop party slots, live defensive balance, STAB coverage, and HM tracking.">
    <title>${escapeHtmlAttr(title)}</title>
    <link rel="icon" href="/favicon.ico">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@600;700&family=Figtree:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap">
    ${styleLinks}
    ${preloadLinks}
  </head>
  <body>
    <div id="${plannerRootId}">${rendered.html}</div>
    <script id="${plannerHandoffId}" type="application/json">${escapeJsonForScript(handoffJson)}</script>
    <script type="module" src="${escapeHtmlAttr(entryAssets.entryScript)}"></script>
  </body>
</html>`;
  }
);
