import { Context, Effect, Option } from "effect";

export interface BrowserHostValue {
  readonly copyShareUrl: (path: string) => Effect.Effect<Option.Option<string>>;
  readonly focusInput: (selector: string) => Effect.Effect<void>;
  readonly readHash: () => Effect.Effect<string>;
  readonly replaceUrl: (
    url: string,
    scrollToTop: boolean
  ) => Effect.Effect<void>;
  readonly scrollToSection: (slug: string) => Effect.Effect<void>;
}

export const staticBrowserHost: BrowserHostValue = {
  copyShareUrl: () => Effect.succeedNone,
  focusInput: () => Effect.void,
  readHash: () => Effect.succeed(""),
  replaceUrl: () => Effect.void,
  scrollToSection: () => Effect.void,
};

export const domBrowserHost = (
  browser: Window,
  page: Document
): BrowserHostValue => ({
  copyShareUrl: Effect.fnUntraced(function* copyDomUrl(path: string) {
    const fullUrl = new URL(path, browser.location.origin).toString();
    const { clipboard } = browser.navigator;

    if (clipboard === undefined) {
      return Option.none<string>();
    }

    return yield* Effect.tryPromise({
      catch: () => Option.none<string>(),
      try: () => clipboard.writeText(fullUrl),
    }).pipe(
      Effect.as(Option.some(fullUrl)),
      Effect.orElseSucceed(() => Option.none<string>())
    );
  }),
  focusInput: (selector) =>
    Effect.sync(() => {
      const input = page.querySelector<HTMLInputElement>(selector);

      input?.focus();
      input?.select();
    }),
  readHash: () => Effect.sync(() => browser.location.hash),
  replaceUrl: (url, scrollToTop) =>
    Effect.sync(() => {
      browser.history.replaceState(browser.history.state, "", url);

      if (scrollToTop) {
        browser.scrollTo({ behavior: "instant", top: 0 });
      }
    }),
  scrollToSection: (slug) =>
    Effect.sync(() => {
      const target = page.querySelector(`#dex-${slug}`);

      if (target === null) {
        return;
      }

      const dock = page.querySelector<HTMLElement>("[data-team-dock]");
      const dockStyle = dock === null ? null : browser.getComputedStyle(dock);

      const offset =
        dock !== null && dockStyle?.position === "sticky"
          ? dock.getBoundingClientRect().height + 16
          : 16;

      const top = Math.max(
        0,
        browser.scrollY + target.getBoundingClientRect().top - offset
      );

      const prefersReducedMotion = browser.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;

      browser.scrollTo({
        behavior: prefersReducedMotion ? "instant" : "smooth",
        top,
      });
    }),
});

export interface MemoryBrowserHostControls {
  readonly copiedUrls: readonly string[];
  readonly focusedSelectors: readonly string[];
  readonly host: BrowserHostValue;
  readonly replacedUrls: readonly string[];
  readonly scrolledSections: readonly string[];
}

export const createMemoryBrowserHost = (options?: {
  readonly clipboardAvailable?: boolean;
  readonly initialHash?: string;
  readonly origin?: string;
}): MemoryBrowserHostControls => {
  const origin = options?.origin ?? "https://pokeplanner.icaro.fr";
  const clipboardAvailable = options?.clipboardAvailable ?? true;
  const copiedUrls: string[] = [];
  const focusedSelectors: string[] = [];
  const replacedUrls: string[] = [];
  const scrolledSections: string[] = [];
  const state = { hash: options?.initialHash ?? "" };

  const host: BrowserHostValue = {
    copyShareUrl: (path) =>
      Effect.sync(() => {
        if (!clipboardAvailable) {
          return Option.none<string>();
        }

        const fullUrl = new URL(path, origin).toString();

        copiedUrls.push(fullUrl);

        return Option.some(fullUrl);
      }),
    focusInput: (selector) =>
      Effect.sync(() => {
        focusedSelectors.push(selector);
      }),
    readHash: () => Effect.sync(() => state.hash),
    replaceUrl: (url) =>
      Effect.sync(() => {
        replacedUrls.push(url);
        const hashIndex = url.indexOf("#");

        state.hash = hashIndex === -1 ? "" : url.slice(hashIndex);
      }),
    scrollToSection: (slug) =>
      Effect.sync(() => {
        scrolledSections.push(slug);
      }),
  };

  return {
    copiedUrls,
    focusedSelectors,
    host,
    replacedUrls,
    scrolledSections,
  };
};

export const BrowserHost = Context.Reference<BrowserHostValue>(
  "@poketeam/web/BrowserHost",
  { defaultValue: () => staticBrowserHost }
);
