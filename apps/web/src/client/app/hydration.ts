import { getGameSummary } from "@poketeam/core/planner-client";
import { Cause, Effect, Layer, Option, Schema } from "effect";
import { Router } from "effect/ui";
import { HtmlHydrate } from "effect/ui/html";

import { loadGameDex } from "../planner/dex-loader.js";
import { AppRoute } from "../routes.js";
import { detectWebMcpContext, registerPlannerWebMcp } from "../web-mcp.js";
import { appRootId, AppShell, appStateId } from "./component.js";
import { browserAppRuntimeLayer } from "./runtime.js";

const decodeSerializedState = Schema.decodeUnknownEffect(
  Schema.fromJsonString(Schema.Record(Schema.String, Schema.Unknown))
);

const createWebMcpAbortController = (): AbortController =>
  new AbortController();

export const hydrateApp = Effect.fn("web.hydrateApp")(
  function* hydrateApp(page: Document) {
    const container = page.querySelector<HTMLDivElement>(`#${appRootId}`);
    const payload = page.querySelector(`#${appStateId}`);
    const browser = page.defaultView;

    if (container === null || payload === null || browser === null) {
      return yield* Effect.logError(
        "App hydration failed: missing root, state payload, or window"
      );
    }

    const initialRoute = AppRoute.parse(browser.location.pathname);

    if (
      Option.isSome(initialRoute) &&
      AppRoute.guards.Plan(initialRoute.value) &&
      getGameSummary(initialRoute.value.params.gameSlug) !== undefined
    ) {
      yield* loadGameDex(initialRoute.value.params.gameSlug).pipe(
        Effect.catchCause((cause) =>
          Effect.logWarning("Initial Pokédex slice preload failed", cause)
        )
      );
    }

    const state = yield* decodeSerializedState(payload.textContent ?? "{}");

    const runtimeContext = yield* Layer.build(
      browserAppRuntimeLayer(browser, page, container)
    );

    const root = yield* HtmlHydrate.hydrateEffect(
      AppShell,
      Router.props(AppRoute),
      container,
      state
    ).pipe(Effect.provide(runtimeContext));

    yield* root.adopted;

    const webMcpContext = detectWebMcpContext(browser.navigator);

    if (Option.isSome(webMcpContext)) {
      const controller = yield* Effect.acquireRelease(
        Effect.sync(createWebMcpAbortController),
        (abortController) =>
          Effect.sync(() => {
            abortController.abort();
          })
      );

      yield* registerPlannerWebMcp(webMcpContext.value, controller.signal).pipe(
        Effect.provide(runtimeContext),
        Effect.catchCause((cause) =>
          Effect.logWarning("WebMCP registration skipped", cause)
        )
      );
    }

    container.dataset.hydrated = "true";

    return yield* Effect.never;
  },
  (_) => Effect.scoped(_),
  Effect.catchCause((cause) =>
    Cause.hasInterruptsOnly(cause)
      ? Effect.interrupt
      : Effect.logError("App hydration failed", cause)
  )
);
