import { DEFAULT_PUBLIC_ORIGIN } from "@poketeam/core/config";
import { getGameSummary } from "@poketeam/core/domain";
import { Effect, Schema } from "effect";
import { HtmlServer } from "effect/ui/html";
import effectUiAssetManifest from "virtual:planner-effect-ui-assets";

import {
  GamePickerApp,
  GamePickerHandoff,
  gamePickerHandoffId,
  gamePickerRootId,
} from "../client/game-picker/component.js";
import { plannerCommandsLayer } from "../client/planner/command.js";
import { PlannerApp } from "../client/planner/component.js";
import {
  PlannerHandoff,
  plannerHandoffId,
  plannerRootId,
} from "../client/planner/model.js";
import type { PlannerPropsValue } from "../client/planner/model.js";
import { normalizePublicOrigin } from "./routes.js";

const encodePlannerHandoff = Schema.encodeEffect(
  Schema.fromJsonString(PlannerHandoff)
);

const encodeGamePickerHandoff = Schema.encodeEffect(
  Schema.fromJsonString(GamePickerHandoff)
);

const escapeJsonForScript = (json: string): string =>
  json.replaceAll("<", "\\u003c").replaceAll(">", "\\u003e");

const escapeHtmlAttr = (value: string): string =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");

interface DocumentShellInput {
  readonly canonicalPath: string;
  readonly description: string;
  readonly entryKey: "game-picker-effect-ui" | "planner-effect-ui";
  readonly extraPreloads?: readonly string[];
  readonly fallbackEntryScript: string;
  readonly handoffId: string;
  readonly handoffJson: string;
  readonly publicOrigin: string;
  readonly renderedHtml: string;
  readonly rootId: string;
  readonly title: string;
}

const buildDocumentHtml = (input: DocumentShellInput): string => {
  const entryAssets = effectUiAssetManifest[input.entryKey] ?? {
    dexModules: {},
    entryScript: input.fallbackEntryScript,
    fontPreloads: [],
    modulePreloads: [],
    stylesheets: [],
  };

  const canonicalUrl = `${normalizePublicOrigin(input.publicOrigin)}${input.canonicalPath}`;

  const fontPreloadLinks = entryAssets.fontPreloads
    .map(
      (href) =>
        `<link rel="preload" href="${escapeHtmlAttr(href)}" as="font" type="font/woff2" crossorigin>`
    )
    .join("\n    ");

  const styleLinks = entryAssets.stylesheets
    .map((href) => `<link rel="stylesheet" href="${escapeHtmlAttr(href)}">`)
    .join("\n    ");

  const allPreloads = [
    ...entryAssets.modulePreloads,
    ...(input.extraPreloads ?? []),
  ];

  const preloadLinks = allPreloads
    .map((href) => `<link rel="modulepreload" href="${escapeHtmlAttr(href)}">`)
    .join("\n    ");

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="theme-color" content="#b81b32">
    <meta name="description" content="${escapeHtmlAttr(input.description)}">
    <meta property="og:type" content="website">
    <meta property="og:title" content="${escapeHtmlAttr(input.title)}">
    <meta property="og:description" content="${escapeHtmlAttr(input.description)}">
    <meta property="og:url" content="${escapeHtmlAttr(canonicalUrl)}">
    <title>${escapeHtmlAttr(input.title)}</title>
    <link rel="canonical" href="${escapeHtmlAttr(canonicalUrl)}">
    <link rel="icon" href="/favicon.ico">
    ${fontPreloadLinks}
    ${styleLinks}
    ${preloadLinks}
  </head>
  <body>
    <div id="${input.rootId}">${input.renderedHtml}</div>
    <script id="${input.handoffId}" type="application/json">${escapeJsonForScript(input.handoffJson)}</script>
    <script type="module" src="${escapeHtmlAttr(entryAssets.entryScript)}"></script>
  </body>
</html>`;
};

export const renderGamePickerHtml = Effect.fn("web.renderGamePickerHtml")(
  function* renderGamePickerHtml(publicOrigin: string = DEFAULT_PUBLIC_ORIGIN) {
    const rendered = yield* HtmlServer.renderToHtml(GamePickerApp, {});

    const handoffJson = yield* encodeGamePickerHandoff({
      props: {},
      state: rendered.state,
    });

    return buildDocumentHtml({
      canonicalPath: "/",
      description:
        "Build a six-Pokémon playthrough team across every mainline game with drag-and-drop party slots, live defensive balance, STAB coverage, and HM tracking.",
      entryKey: "game-picker-effect-ui",
      fallbackEntryScript: "/src/client/game-picker/entry.ts",
      handoffId: gamePickerHandoffId,
      handoffJson,
      publicOrigin,
      renderedHtml: rendered.html,
      rootId: gamePickerRootId,
      title: "Pokémon Team Planner",
    });
  }
);

export const renderPlannerHtml = Effect.fn("web.renderPlannerHtml")(
  function* renderPlannerHtml(
    props: PlannerPropsValue,
    publicOrigin: string = DEFAULT_PUBLIC_ORIGIN
  ) {
    const rendered = yield* HtmlServer.renderToHtml(PlannerApp, props).pipe(
      Effect.provide(plannerCommandsLayer)
    );

    const handoffJson = yield* encodePlannerHandoff({
      props,
      state: rendered.state,
    });

    const game = getGameSummary(props.gameSlug);

    const title =
      game === undefined
        ? "Pokémon Team Planner"
        : `${game.name} — Pokémon Team Planner`;

    const description =
      game === undefined
        ? "Build a six-Pokémon playthrough team with drag-and-drop party slots, live defensive balance, STAB coverage, and HM tracking."
        : `Plan your six-Pokémon team for ${game.name} with drag-and-drop party slots, generation-accurate defensive matchups, STAB coverage, and HM tracking.`;

    const canonicalPath = `/plan/${props.gameSlug}`;

    const dexModule =
      effectUiAssetManifest["planner-effect-ui"]?.dexModules[props.gameSlug];

    return buildDocumentHtml({
      canonicalPath,
      description,
      entryKey: "planner-effect-ui",
      extraPreloads: dexModule === undefined ? [] : [dexModule],
      fallbackEntryScript: "/src/client/planner/entry.ts",
      handoffId: plannerHandoffId,
      handoffJson,
      publicOrigin,
      renderedHtml: rendered.html,
      rootId: plannerRootId,
      title,
    });
  }
);
