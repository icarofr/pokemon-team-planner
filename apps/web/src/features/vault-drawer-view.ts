import {
  getGameSummary,
  getPokemonForGame,
} from "@poketeam/core/planner-client";
import type { SavedTeamValue } from "@poketeam/core/planner-client";
import type { Html } from "effect/ui/html";
import { Dialog } from "effect/ui/kit";

import { PlannerMessage } from "../client/planner/message.js";
import type { PlannerMessageValue } from "../client/planner/message.js";
import { VaultState } from "../client/planner/model.js";
import type { PlannerModelValue } from "../client/planner/model.js";
import { closeIcon, trashIcon, vaultIcon } from "./ui/icons.js";

type PlannerHtml = Html.H<PlannerMessageValue>;

const savedTeamCard = (h: PlannerHtml, team: SavedTeamValue) => {
  const game = getGameSummary(team.game);

  return h.li
    .key(team.id)
    .class("flex flex-col gap-3 rounded-2xl border border-rule bg-surface p-4")
    .children(
      h.div.class("flex items-start justify-between gap-2").children(
        h.div
          .class("flex flex-col gap-0.5")
          .children(
            h.h4
              .class("font-display text-sm font-bold text-foreground")
              .children(team.title),
            h.p
              .class("text-xs text-muted-foreground")
              .children(game?.name ?? team.game)
          ),
        h.div.class("flex items-center gap-1.5").children(
          h.button
            .attr("type", "button")
            .class(
              "poketeam-control inline-flex h-8 cursor-pointer items-center rounded-full bg-brand-soft px-3.5 text-xs font-semibold text-brand-soft-foreground hover:opacity-90"
            )
            .on(
              "click",
              PlannerMessage.LoadedSavedTeam({
                gameSlug: team.game,
                members: team.members,
                title: team.title,
              })
            )
            .children("Load"),
          h.button
            .attr("type", "button")
            .attr("aria-label", `Delete ${team.title}`)
            .class(
              "poketeam-control inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-negative-soft hover:text-negative"
            )
            .on(
              "click",
              PlannerMessage.RequestedDeleteSavedTeam({ id: team.id })
            )
            .children(trashIcon(h, "h-3.5 w-3.5"))
        )
      ),
      team.notes === undefined
        ? false
        : h.p.class("text-xs text-secondary-foreground").children(team.notes),
      h.div.class("flex flex-wrap gap-1.5").children(
        ...team.members.map((member) => {
          const card = getPokemonForGame(team.game, member.slug);

          return h.div
            .key(`${team.id}-${member.slug}`)
            .class(
              "flex items-center gap-1.5 rounded-full bg-surface-elevated px-2.5 py-1 text-xs font-semibold text-foreground"
            )
            .children(
              card === undefined
                ? false
                : h.img.attrs({
                    alt: card.name,
                    class: "h-5 w-5 shrink-0 object-contain",
                    decoding: "async",
                    height: "20",
                    loading: "lazy",
                    src: card.spritePath,
                    width: "20",
                  }),
              card?.name ?? member.slug
            );
        })
      )
    );
};

export const vaultDrawerControl = (h: PlannerHtml, model: PlannerModelValue) =>
  Dialog(h, {
    key: "team-vault",
    onEmit: {
      RequestedClose: () => PlannerMessage.ClosedVault(),
      RequestedOpen: () => PlannerMessage.OpenedVault(),
      Settled: () => PlannerMessage.NoOp(),
    },
    props: {
      modal: true,
      open: model.vaultOpen,
    },
    view: (dialog) =>
      h.div.class("inline-flex items-center").children(
        dialog
          .trigger(
            h.button.class(
              "poketeam-control inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-white/25 bg-black/20 px-2.5 text-xs font-semibold whitespace-nowrap text-rail-ink hover:bg-black/30 sm:px-3.5 sm:text-[13px]"
            )
          )
          .children(vaultIcon(h, "h-3.5 w-3.5"), "Team Vault"),
        dialog
          .portal(
            h.div.attr("data-vault-open", model.vaultOpen ? "true" : "false")
          )
          ?.children(
            dialog.backdrop(
              h.div.class(
                "poketeam-backdrop fixed inset-0 z-40 bg-black/45 backdrop-blur-xs"
              )
            ),
            dialog
              .viewport(h.div.class("fixed inset-0 z-50 flex justify-end"))
              .children(
                dialog
                  .popup(
                    h.div.class(
                      "poketeam-drawer relative z-10 flex h-full w-full max-w-md flex-col gap-6 overflow-y-auto overscroll-contain bg-surface p-6 text-foreground shadow-[var(--shadow-floating)]"
                    )
                  )
                  .children(
                    h.div
                      .class(
                        "flex items-start justify-between gap-4 border-b border-rule pb-4"
                      )
                      .children(
                        h.div
                          .class("flex flex-col gap-0.5")
                          .children(
                            dialog
                              .title(
                                h.h2.class(
                                  "font-display text-lg font-bold tracking-[-0.015em] text-foreground"
                                )
                              )
                              .children("Team Vault"),
                            dialog
                              .description(
                                h.p.class("text-xs text-muted-foreground")
                              )
                              .children(
                                "Saved privately on this device · share any squad via URL"
                              )
                          ),
                        dialog
                          .close(
                            h.button
                              .attr("aria-label", "Close Team Vault")
                              .class(
                                "poketeam-control inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-surface-elevated text-secondary-foreground hover:bg-surface-subtle hover:text-foreground"
                              )
                          )
                          .children(closeIcon(h, "h-4 w-4"))
                      ),
                    h.form
                      .class(
                        "flex flex-col gap-3 rounded-2xl bg-surface-elevated p-4"
                      )
                      .on("submit", () => PlannerMessage.RequestedSaveTeam())
                      .children(
                        h.span
                          .class("text-xs font-bold text-secondary-foreground")
                          .children("Save current team"),
                        h.label
                          .attrs({ class: "sr-only", for: "vault-team-title" })
                          .children("Team title"),
                        dialog
                          .initialFocus(
                            h.input.attrs({
                              class:
                                "h-10 rounded-xl border border-rule bg-surface px-3.5 text-sm text-foreground placeholder:text-muted-foreground hover:border-rule-strong",
                              id: "vault-team-title",
                              name: "title",
                              placeholder: "Team title",
                              type: "text",
                            })
                          )
                          .value(model.saveTitle)
                          .on("input", ({ value }) =>
                            PlannerMessage.UpdatedSaveTitle({ value })
                          ),
                        h.label
                          .attrs({ class: "sr-only", for: "vault-team-notes" })
                          .children("Team notes"),
                        h.input
                          .attrs({
                            class:
                              "h-10 rounded-xl border border-rule bg-surface px-3.5 text-sm text-foreground placeholder:text-muted-foreground hover:border-rule-strong",
                            id: "vault-team-notes",
                            name: "notes",
                            placeholder: "Notes (optional)",
                            type: "text",
                          })
                          .value(model.saveNotes)
                          .on("input", ({ value }) =>
                            PlannerMessage.UpdatedSaveNotes({ value })
                          ),
                        h.button
                          .attr("type", "submit")
                          .disabled(model.savingTeam)
                          .class(
                            "poketeam-control inline-flex h-10 cursor-pointer items-center justify-center rounded-full bg-accent px-5 text-[13px] font-semibold text-on-accent hover:bg-accent-hover disabled:opacity-50"
                          )
                          .children(
                            model.savingTeam ? "Saving…" : "Save to vault"
                          )
                      ),
                    h.div.class("flex flex-col gap-3").children(
                      h.h3
                        .class("text-xs font-bold text-secondary-foreground")
                        .children("Saved teams"),
                      VaultState.match(model.vaultState, {
                        Failed: ({ message }) =>
                          h.p
                            .attr("role", "alert")
                            .class(
                              "rounded-2xl bg-negative-soft p-3.5 text-xs font-semibold text-on-negative-soft"
                            )
                            .children(message),
                        Idle: () =>
                          h.p
                            .class("text-xs text-muted-foreground")
                            .children("Open the vault to view saved teams"),
                        Loaded: ({ teams }) =>
                          teams.length === 0
                            ? h.p
                                .class(
                                  "rounded-2xl bg-surface-elevated/60 p-6 text-center text-xs font-medium text-muted-foreground"
                                )
                                .children("No saved teams yet")
                            : h.ul
                                .class("flex flex-col gap-3")
                                .children(
                                  ...teams.map((team) => savedTeamCard(h, team))
                                ),
                        Loading: () =>
                          h.p
                            .attr("role", "status")
                            .class("text-xs text-muted-foreground")
                            .children("Loading saved teams…"),
                      })
                    )
                  )
              )
          )
      ),
  });
