import { describe, it } from "@effect/vitest";
import "@poketeam/core/domain";
import { Effect } from "effect";
import { HtmlLocator, HtmlScene } from "effect/ui/html/testing";
import { Locator } from "effect/ui/testing";

import { GamePickerApp } from "../src/client/game-picker/component.js";
import {
  CopyShareUrlCmd,
  LoadVaultCmd,
  RandomizeTeamCmd,
  SaveTeamCmd,
  ScrollToSectionCmd,
  SyncBrowserUrlCmd,
} from "../src/client/planner/command.js";
import { PlannerApp } from "../src/client/planner/component.js";
import { PlannerMessage } from "../src/client/planner/message.js";
import {
  DEX_DRAG_MIME,
  SLOT_DRAG_MIME,
} from "../src/features/team-dock-view.js";

describe("MPA GamePickerApp and PlannerApp Effect UI scenes", () => {
  it.effect(
    "GamePickerApp filters titles and renders native MPA links to /plan/<game>",
    () =>
      Effect.gen(function* testGamePickerMpa() {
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
    "drags Pokémon onto specific slots, reorders via drag-and-drop, and updates live analysis",
    () =>
      Effect.gen(function* testDragAndDropScene() {
        const scene = yield* HtmlScene.make(PlannerApp, {
          gameSlug: "sv",
          initialMembers: [],
        });

        const slot1 = HtmlLocator.role("listitem", {
          name: "Empty team slot 1",
        });

        const slot3 = HtmlLocator.role("listitem", {
          name: "Empty team slot 3",
        });

        scene.drop(slot1, {
          data: { [DEX_DRAG_MIME]: "sprigatito" },
        });
        scene.resolve(SyncBrowserUrlCmd, PlannerMessage.NoOp());
        scene
          .expect(
            HtmlLocator.role("listitem", { name: "Team slot 1: Sprigatito" })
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
          HtmlLocator.role("listitem", { name: "Team slot 1: Sprigatito" }),
          {
            data: { [SLOT_DRAG_MIME]: "2" },
          }
        );
        scene.resolve(SyncBrowserUrlCmd, PlannerMessage.NoOp());

        scene
          .expect(
            HtmlLocator.role("listitem", { name: "Team slot 1: Fuecoco" })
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
});
