import { getGameSummary } from "@poketeam/core/planner-client";
import { Cause, Effect, Layer, Option, Queue, Schema, Stream } from "effect";
import { Router } from "effect/ui";
import { BrowserRouter, HtmlHydrate } from "effect/ui/html";

import { plannerCommandsLayer } from "../planner/command.js";
import { loadGameDex } from "../planner/dex-loader.js";
import { DexRevealStream, PlannerHashStream } from "../planner/location.js";
import { AppRoute } from "../routes.js";
import { detectWebMcpContext, registerPlannerWebMcp } from "../web-mcp.js";
import { appRootId, AppShell, appStateId } from "./component.js";

const decodeSerializedState = Schema.decodeUnknownEffect(
  Schema.fromJsonString(Schema.Record(Schema.String, Schema.Unknown))
);

const createWebMcpAbortController = (): AbortController =>
  new AbortController();

const createDexRevealStream = (
  container: HTMLElement
): Stream.Stream<string> => {
  if (!("IntersectionObserver" in globalThis)) {
    return Stream.never;
  }

  return Stream.callback<string>((queue) =>
    Effect.gen(function* watchSentinels() {
      const intersection = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) {
              continue;
            }

            const slug =
              entry.target instanceof HTMLElement
                ? entry.target.dataset.dexSentinel
                : undefined;

            if (slug !== undefined && slug.length > 0) {
              Queue.offerUnsafe(queue, slug);
            }
          }
        },
        { rootMargin: "480px 0px" }
      );

      const observeAll = () => {
        const sentinels = container.querySelectorAll("[data-dex-sentinel]");

        for (const sentinel of sentinels) {
          intersection.observe(sentinel);
        }
      };

      observeAll();

      const mutation = new MutationObserver(() => {
        observeAll();
      });

      mutation.observe(container, { childList: true, subtree: true });

      yield* Effect.addFinalizer(() =>
        Effect.sync(() => {
          mutation.disconnect();
          intersection.disconnect();
        })
      );
    })
  );
};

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
      yield* loadGameDex(initialRoute.value.params.gameSlug);
    }

    const state = yield* decodeSerializedState(payload.textContent ?? "{}");

    const hashes = Stream.fromEventListener(browser, "hashchange").pipe(
      Stream.map(() => browser.location.hash),
      Stream.filter((hash) => !hash.startsWith("#dex-"))
    );

    const reveals = createDexRevealStream(container);

    const routerLayer = BrowserRouter.layer({
      routes: AppRoute,
      window: browser,
    });

    const runtimeLayer = Layer.provideMerge(plannerCommandsLayer, routerLayer);
    const runtimeContext = yield* Layer.build(runtimeLayer);

    const root = yield* HtmlHydrate.hydrateEffect(
      AppShell,
      Router.props(AppRoute),
      container,
      state
    ).pipe(
      Effect.provide(runtimeContext),
      Effect.provideService(PlannerHashStream, hashes),
      Effect.provideService(DexRevealStream, reveals)
    );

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
        Effect.ignore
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
