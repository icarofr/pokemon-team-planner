import { DEFAULT_PUBLIC_ORIGIN } from "@poketeam/core/config";
import { getGameSummary } from "@poketeam/core/domain";
import { Effect } from "effect";
import { Router } from "effect/ui";
import { HtmlServer } from "effect/ui/html";
import effectUiAssetManifest from "virtual:planner-effect-ui-assets";

import { appRootId, AppShell, appStateId } from "../client/app/component.js";
import { ssrAppRuntimeLayer } from "../client/app/runtime.js";
import { AppRoute } from "../client/routes.js";
import { normalizePublicOrigin } from "./routes.js";

const escapeHtmlAttr = (value: string): string =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");

const extractRenderedTitle = (headHtml: string, fallback: string): string => {
  const match = /<title>(?<title>[^<]+)<\/title>/u.exec(headHtml);

  return match?.groups?.title ?? fallback;
};

interface DocumentShellInput {
  readonly canonicalPath: string;
  readonly description: string;
  readonly extraPreloads?: readonly string[];
  readonly renderedHead: string;
  readonly renderedHtml: string;
  readonly serializedState: string;
  readonly publicOrigin: string;
}

const buildDocumentHtml = (input: DocumentShellInput): string => {
  const entryAssets = effectUiAssetManifest["app-effect-ui"] ?? {
    dexModules: {},
    entryScript: "/src/client/app/entry.ts",
    fontPreloads: [],
    modulePreloads: [],
    stylesheets: [],
  };

  const canonicalUrl = `${normalizePublicOrigin(input.publicOrigin)}${input.canonicalPath}`;

  const ogTitle = extractRenderedTitle(
    input.renderedHead,
    "Pokémon Team Planner"
  );

  const headTags =
    input.renderedHead.trim().length > 0
      ? input.renderedHead
      : `<title>${escapeHtmlAttr(ogTitle)}</title>`;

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
    <meta property="og:title" content="${escapeHtmlAttr(ogTitle)}">
    <meta property="og:description" content="${escapeHtmlAttr(input.description)}">
    <meta property="og:url" content="${escapeHtmlAttr(canonicalUrl)}">
    ${headTags}
    <link rel="canonical" href="${escapeHtmlAttr(canonicalUrl)}">
    <link rel="icon" href="/favicon.ico">
    ${fontPreloadLinks}
    ${styleLinks}
    ${preloadLinks}
  </head>
  <body>
    <div id="${appRootId}">${input.renderedHtml}</div>
    <script id="${appStateId}" type="application/json">${input.serializedState}</script>
    <script type="module" src="${escapeHtmlAttr(entryAssets.entryScript)}"></script>
  </body>
</html>`;
};

const renderShellAt = (url: string) =>
  HtmlServer.renderToHtml(AppShell, Router.props(AppRoute)).pipe(
    Effect.provide(ssrAppRuntimeLayer(url))
  );

export const renderGamePickerHtml = Effect.fn("web.renderGamePickerHtml")(
  function* renderGamePickerHtml(publicOrigin: string = DEFAULT_PUBLIC_ORIGIN) {
    const rendered = yield* renderShellAt(AppRoute.Home.href());

    return buildDocumentHtml({
      canonicalPath: "/",
      description:
        "Build a six-Pokémon playthrough team across every mainline game with drag-and-drop party slots, live defensive balance, STAB coverage, and HM tracking.",
      publicOrigin,
      renderedHead: rendered.head,
      renderedHtml: rendered.html,
      serializedState: HtmlServer.serializeState(rendered.state),
    });
  }
);

export const renderPlannerHtml = Effect.fn("web.renderPlannerHtml")(
  function* renderPlannerHtml(
    gameSlug: string,
    publicOrigin: string = DEFAULT_PUBLIC_ORIGIN
  ) {
    const canonicalPath = AppRoute.Plan.href({ params: { gameSlug } });
    const rendered = yield* renderShellAt(canonicalPath);
    const game = getGameSummary(gameSlug);

    const description =
      game === undefined
        ? "Build a six-Pokémon playthrough team with drag-and-drop party slots, live defensive balance, STAB coverage, and HM tracking."
        : `Plan your six-Pokémon team for ${game.name} with drag-and-drop party slots, generation-accurate defensive matchups, STAB coverage, and HM tracking.`;

    const dexModule =
      effectUiAssetManifest["app-effect-ui"]?.dexModules[gameSlug];

    return buildDocumentHtml({
      canonicalPath,
      description,
      extraPreloads: dexModule === undefined ? [] : [dexModule],
      publicOrigin,
      renderedHead: rendered.head,
      renderedHtml: rendered.html,
      serializedState: HtmlServer.serializeState(rendered.state),
    });
  }
);
