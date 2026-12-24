import { describe, expect, it } from "@effect/vitest";
import "@poketeam/core/domain";
import { Effect, Layer } from "effect";
import { Router } from "effect/ui";
import { HtmlLocator, HtmlScene } from "effect/ui/html/testing";
import { Locator, TestHost } from "effect/ui/testing";

import { AppShell } from "../src/client/app/component.js";
import { GamePickerApp } from "../src/client/game-picker/component.js";
import {
  CopyShareUrlCmd,
  LoadVaultCmd,
  plannerCommandsLayer,
  RandomizeTeamCmd,
  ReadInitialHashCmd,
  SaveTeamCmd,
  ScrollToSectionCmd,
  SyncBrowserUrlCmd,
} from "../src/client/planner/command.js";
import { PlannerApp } from "../src/client/planner/component.js";
import { PlannerMessage } from "../src/client/planner/message.js";
import { AppRoute } from "../src/client/routes.js";
import {
  DEX_DRAG_MIME,
  SLOT_DRAG_MIME,
} from "../src/features/team-dock-view.js";

describe("SPA AppShell (effect/ui/Router) & PlannerApp Effect UI scenes", () => {
  it.effect(
    "AppShell navigates between Home, /plan/<game>, Back, /plan redirect, and NotFound via effect/ui/Router",
    () => {
      const history = Router.memoryHistory(AppRoute.Home.href());

      const routerLayer = Router.memory({
        history,
        routes: AppRoute,
      });

      const appTestLayer = Layer.mergeAll(
        TestHost.layer(),
        Layer.provideMerge(plannerCommandsLayer, routerLayer)
      );

      return Effect.scoped(
        Effect.gen(function* testSpaNavigation() {
          const root = yield* TestHost.mount(AppShell, Router.props(AppRoute));

          yield* TestHost.settle;
          const initialRoute = root.model()?.route;

          expect(
            initialRoute !== undefined && AppRoute.guards.Home(initialRoute)
          ).toBe(true);

          const router = yield* Router.Router;

          yield* router.navigate(
            AppRoute.Plan.href({ params: { gameSlug: "sv" } })
          );
          yield* TestHost.settle;
          const svRoute = root.model()?.route;

          expect(svRoute !== undefined && AppRoute.guards.Plan(svRoute)).toBe(
            true
          );
          expect(history.entries()).toEqual(["/", "/plan/sv"]);

          yield* router.back;
          yield* TestHost.settle;
          const backRoute = root.model()?.route;

          expect(
            backRoute !== undefined && AppRoute.guards.Home(backRoute)
          ).toBe(true);
          expect(history.index()).toBe(0);

          yield* router.navigate("/nowhere");
          yield* TestHost.settle;
          const missingRoute = root.model()?.route;

          expect(
            missingRoute !== undefined && AppRoute.guards.NotFound(missingRoute)
          ).toBe(true);

          yield* router.navigate("/plan");
          yield* TestHost.settle;
          const redirectedRoute = root.model()?.route;

          expect(
            redirectedRoute !== undefined &&
              AppRoute.guards.Home(redirectedRoute)
          ).toBe(true);
        })
      ).pipe(Effect.provide(appTestLayer));
    }
  );

  it.effect(
    "GamePickerApp filters titles and renders typed AppRoute links to /plan/<game>",
    () =>
      Effect.gen(function* testGamePicker() {
        const scene = yield* HtmlScene.make(GamePickerApp, {});

        scene.expect(Locator.text("Select a game")).toExist();

        const search = HtmlLocator.role("searchbox", { name: "Search games" });

        scene.type(search, "scarlet");
        scene
          .expect(
            HtmlLocator.role("link", {
              name: "Plan team for Pokémon Scarlet and Pokémon Violet",
            })
          )
          .toExist();
        scene.expectNone();
      })
  );

  it.effect(
    "drags Pokémon onto specific slots, reorders via drag-and-drop, and hydrates shared hashes on init",
    () =>
      Effect.gen(function* testDragAndDropScene() {
        const scene = yield* HtmlScene.make(PlannerApp, {
          gameSlug: "sv",
          initialMembers: [],
        });

        scene.resolve(
          ReadInitialHashCmd,
          PlannerMessage.SyncedLocation({ hash: "#sv+quaxly" })
        );
        scene
          .expect(HtmlLocator.role("listitem", { name: "Team slot 1: Quaxly" }))
          .toExist();

        const slot2 = HtmlLocator.role("listitem", {
          name: "Empty team slot 2",
        });

        const slot3 = HtmlLocator.role("listitem", {
          name: "Empty team slot 3",
        });

        scene.drop(slot2, {
          data: { [DEX_DRAG_MIME]: "sprigatito" },
        });
        scene.resolve(SyncBrowserUrlCmd, PlannerMessage.NoOp());
        scene
          .expect(
            HtmlLocator.role("listitem", { name: "Team slot 2: Sprigatito" })
          )
          .toExist();

        scene.drop(slot3, {
          data: { [DEX_DRAG_MIME]: "fuecoco" },
        });
        scene.resolve(SyncBrowserUrlCmd, PlannerMessage.NoOp());
        scene
          .expect(
            HtmlLocator.role("listitem", { name: "Team slot 3: Fuecoco" })
          )
          .toExist();

        scene.drop(
          HtmlLocator.role("listitem", { name: "Team slot 2: Sprigatito" }),
          {
            data: { [SLOT_DRAG_MIME]: "2" },
          }
        );
        scene.resolve(SyncBrowserUrlCmd, PlannerMessage.NoOp());

        scene
          .expect(
            HtmlLocator.role("listitem", { name: "Team slot 2: Fuecoco" })
          )
          .toExist();
        scene
          .expect(
            HtmlLocator.role("listitem", { name: "Team slot 3: Sprigatito" })
          )
          .toExist();
        scene.expectNone();
      })
  );

  it.effect(
    "filters the Pokédex, dispatches RandomizeTeamCmd, and persists through Team Vault commands",
    () =>
      Effect.gen(function* testFiltersAndVault() {
        const scene = yield* HtmlScene.make(PlannerApp, {
          gameSlug: "sv",
          initialMembers: [{ slug: "meowscarada" }],
        });

        scene.resolve(ReadInitialHashCmd, PlannerMessage.NoOp());

        const searchInput = HtmlLocator.role("searchbox", {
          name: "Search Pokémon",
        });

        scene.type(searchInput, "tinkaton");
        scene
          .expect(HtmlLocator.role("button", { name: "Add Tinkaton to team" }))
          .toExist();

        scene.click(HtmlLocator.role("button", { name: "Randomize" }));
        scene.resolve(
          RandomizeTeamCmd,
          PlannerMessage.RandomizedTeam({
            members: [{ slug: "sprigatito" }, { slug: "quaxly" }],
          })
        );
        scene.resolve(SyncBrowserUrlCmd, PlannerMessage.NoOp());
        scene
          .expect(
            HtmlLocator.role("listitem", { name: "Team slot 1: Sprigatito" })
          )
          .toExist();

        scene.click(HtmlLocator.role("button", { name: "Team Vault" }));
        scene.resolve(LoadVaultCmd, PlannerMessage.LoadedVault({ teams: [] }));
        scene.expect(Locator.text("Save current team")).toExist();

        const titleInput = HtmlLocator.placeholder("Team title");

        scene.type(titleInput, "Paldea Run");
        scene.click(HtmlLocator.role("button", { name: "Save to vault" }));
        scene.resolve(
          SaveTeamCmd,
          PlannerMessage.SavedTeamSucceeded({
            team: {
              createdAtIso: "2026-12-22T00:00:00.000Z",
              game: "sv",
              id: "team_99",
              members: [{ slug: "sprigatito" }, { slug: "quaxly" }],
              shareHash: "#sv+sprigatito+quaxly",
              title: "Paldea Run",
            },
          })
        );
        scene.expect(Locator.text("Paldea Run")).toExist();
        scene.fireDocument("keydown", { key: "Escape" });
        scene.expect(Locator.text("Save current team")).toBeAbsent();

        scene.click(HtmlLocator.role("button", { name: "Clear" }));
        scene.resolve(SyncBrowserUrlCmd, PlannerMessage.NoOp());
        scene
          .expect(HtmlLocator.role("listitem", { name: "Empty team slot 1" }))
          .toExist();

        scene.click(HtmlLocator.role("button", { name: "Undo" }));
        scene.resolve(SyncBrowserUrlCmd, PlannerMessage.NoOp());
        scene
          .expect(
            HtmlLocator.role("listitem", { name: "Team slot 1: Sprigatito" })
          )
          .toExist();
        scene.expectNone();
      })
  );

  it.effect(
    "scrolls to Pokédex sections without mutating hash, keeps filter chips during search, and offers undo on slot removal",
    () =>
      Effect.gen(function* testUiRegressionFixes() {
        const scene = yield* HtmlScene.make(PlannerApp, {
          gameSlug: "sv",
          initialMembers: [{ slug: "meowscarada" }],
        });

        scene.resolve(ReadInitialHashCmd, PlannerMessage.NoOp());

        scene.click(HtmlLocator.role("button", { name: /Kitakami/iu }));
        scene.resolve(ScrollToSectionCmd, PlannerMessage.NoOp());

        scene.click(HtmlLocator.role("button", { name: "Filters" }));
        scene.click(HtmlLocator.role("button", { name: "Fully evolved" }));
        scene.click(HtmlLocator.role("button", { name: /^Filters/iu }));

        const searchInput = HtmlLocator.role("searchbox", {
          name: "Search Pokémon",
        });

        scene.type(searchInput, "fue");
        scene
          .expect(
            HtmlLocator.role("button", { name: "Remove Fully evolved filter" })
          )
          .toExist();

        scene.click(
          HtmlLocator.role("button", { name: "Remove Meowscarada from team" })
        );
        scene.resolve(SyncBrowserUrlCmd, PlannerMessage.NoOp());
        scene.expect(Locator.text("Removed from party")).toExist();
        scene.click(HtmlLocator.role("button", { name: "Undo" }));
        scene.resolve(SyncBrowserUrlCmd, PlannerMessage.NoOp());
        scene
          .expect(
            HtmlLocator.role("listitem", { name: "Team slot 1: Meowscarada" })
          )
          .toExist();

        scene.click(HtmlLocator.role("button", { name: "Share" }));
        scene.resolve(CopyShareUrlCmd, PlannerMessage.FailedCopyShareLink());
        scene.expect(Locator.text("Clipboard unavailable")).toExist();
        scene.expectNone();
      })
  );

  it("AppRoute redirects /plan to Home and round-trips /plan/<game>", () => {
    const planHref = AppRoute.Plan.href({ params: { gameSlug: "rby" } });

    expect(planHref).toBe("/plan/rby");
    expect(Layer.isLayer(Router.memory({ routes: AppRoute }))).toBe(true);
  });
});
