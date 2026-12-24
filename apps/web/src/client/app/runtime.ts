import { teamVaultOffLayer } from "@poketeam/core/team-vault-off";
import { browserTeamVaultLayer } from "@poketeam/team-vault/browser";
import { Effect, Layer, Queue, Stream } from "effect";
import { Router } from "effect/ui";
import { BrowserRouter } from "effect/ui/html";

import {
  BrowserHost,
  domBrowserHost,
  staticBrowserHost,
} from "../browser-host.js";
import { plannerCommandsLayer } from "../planner/command.js";
import { DexRevealStream, PlannerHashStream } from "../planner/location.js";
import { AppRoute } from "../routes.js";
import { PlannerRpc } from "../rpc.js";

const createDexRevealStream = (
  browser: Window,
  container: HTMLElement
): Stream.Stream<string> => {
  if (!("IntersectionObserver" in browser)) {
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

const isTeamHash = (hash: string): boolean =>
  hash.length > 1 && !hash.startsWith("#dex-");

export const browserAppRuntimeLayer = (
  browser: Window,
  page: Document,
  container: HTMLElement
) => {
  const routerLayer = BrowserRouter.layer({
    routes: AppRoute,
    window: browser,
  });

  const hashStreamLayer = Layer.effect(
    PlannerHashStream,
    Effect.gen(function* makeHashStream() {
      const router = yield* Router.Router;

      const browserHashes = Stream.fromEventListener(
        browser,
        "hashchange"
      ).pipe(Stream.map(() => browser.location.hash));

      const routerHashes = router.changes.pipe(
        Stream.map((location) => location.hash)
      );

      return Stream.merge(browserHashes, routerHashes).pipe(
        Stream.filter(isTeamHash)
      );
    })
  );

  const coreServices = Layer.mergeAll(
    routerLayer,
    PlannerRpc.layer,
    browserTeamVaultLayer(browser.localStorage),
    Layer.succeed(BrowserHost, domBrowserHost(browser, page)),
    Layer.succeed(DexRevealStream, createDexRevealStream(browser, container))
  );

  return Layer.provideMerge(
    Layer.mergeAll(plannerCommandsLayer, hashStreamLayer),
    coreServices
  );
};

export const ssrAppRuntimeLayer = (url: string) => {
  const coreServices = Layer.mergeAll(
    Router.static({ routes: AppRoute, url }),
    PlannerRpc.layer,
    teamVaultOffLayer,
    Layer.succeed(BrowserHost, staticBrowserHost),
    Layer.succeed(PlannerHashStream, Stream.never),
    Layer.succeed(DexRevealStream, Stream.never)
  );

  return Layer.provideMerge(plannerCommandsLayer, coreServices);
};
