import { Cause, Effect, Option, Queue, Schema, Stream } from "effect";
import { HtmlHydrate } from "effect/ui/html";

import { detectWebMcpContext, registerPlannerWebMcp } from "../web-mcp.js";
import { plannerCommandsLayer } from "./command.js";
import { PlannerApp } from "./component.js";
import { loadGameDex } from "./dex-loader.js";
import { DexRevealStream, PlannerHashStream } from "./location.js";
import { PlannerMessage } from "./message.js";
import { PlannerHandoff, plannerHandoffId, plannerRootId } from "./model.js";

const decodeHandoff = Schema.decodeEffect(
  Schema.fromJsonString(PlannerHandoff)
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

export const hydratePlanner = Effect.fn("hydratePlanner")(
  function* hydratePlanner(page: Document) {
    const container = page.querySelector<HTMLDivElement>(`#${plannerRootId}`);
    const payload = page.querySelector(`#${plannerHandoffId}`);
    const browser = page.defaultView;

    if (container === null || payload === null || browser === null) {
      return yield* Effect.logError(
        "Planner hydration failed: missing root, handoff, or window"
      );
    }

    const { props, state } = yield* decodeHandoff(payload.textContent ?? "");

    yield* loadGameDex(props.gameSlug);

    const hashes = Stream.merge(
      Stream.fromEventListener(browser, "hashchange"),
      Stream.fromEventListener(browser, "popstate")
    ).pipe(
      Stream.map(() => browser.location.hash),
      Stream.filter((hash) => !hash.startsWith("#dex-"))
    );

    const reveals = createDexRevealStream(container);

    const root = yield* HtmlHydrate.hydrateEffect(
      PlannerApp,
      props,
      container,
      state
    ).pipe(
      Effect.provideService(PlannerHashStream, hashes),
      Effect.provideService(DexRevealStream, reveals)
    );

    yield* root.adopted;

    if (
      browser.location.hash.length > 1 &&
      !browser.location.hash.startsWith("#dex-")
    ) {
      root.send(PlannerMessage.SyncedLocation({ hash: browser.location.hash }));
    }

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
  Effect.provide(plannerCommandsLayer),
  (_) => Effect.scoped(_),
  Effect.catchCause((cause) =>
    Cause.hasInterruptsOnly(cause)
      ? Effect.interrupt
      : Effect.logError("Planner hydration failed", cause)
  )
);
