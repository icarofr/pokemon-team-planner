import { watchActor } from "@poketeam/capability/actor-watch";
import {
  createEffectActor,
  createEffectLogic,
  join,
  setupEffect,
} from "@xstate/effect";
import { Clock, Data, Effect, Schema } from "effect";
import type { Cause } from "effect";
import { types } from "xstate";

import { analyzeTeamForGame } from "./analysis.js";
import {
  getGameSummary,
  getPokemonMapForGame,
  listAllGames,
} from "./catalog.js";
import { EventSink } from "./event-sink-port.js";
import {
  InvalidTeamError,
  TeamMemberSpec,
  UnknownGameError,
  UnknownPokemonError,
} from "./schema.js";
import type { TeamAnalysisValue, TeamMemberSpecValue } from "./schema.js";

export type AnalysisMachineError =
  | InvalidTeamError
  | UnknownGameError
  | UnknownPokemonError;

export type AnalysisOutcome = Data.TaggedEnum<{
  Analyzed: { readonly analysis: TeamAnalysisValue };
  Rejected: { readonly cause: Cause.Cause<AnalysisMachineError> };
}>;

export const analysisOutcome = Data.taggedEnum<AnalysisOutcome>();

interface AnalysisContext {
  readonly analysis: TeamAnalysisValue | undefined;
  readonly game: string;
  readonly members: readonly TeamMemberSpecValue[];
  readonly outcome: AnalysisOutcome | undefined;
  readonly surface: string;
}

const ValidateInput = Schema.Struct({
  game: Schema.String,
  members: Schema.Array(TeamMemberSpec),
});

const validateAndAnalyze = createEffectLogic({
  effect: Effect.fnUntraced(function* validateTeam({ input }) {
    const gameSummary = getGameSummary(input.game);

    if (gameSummary === undefined) {
      return yield* Effect.fail(
        new UnknownGameError({
          availableGames: listAllGames().map((item) => item.slug),
          game: input.game,
        })
      );
    }

    if (input.members.length > 6) {
      return yield* Effect.fail(
        new InvalidTeamError({
          reason: `A team can hold at most 6 Pokémon, received ${input.members.length}.`,
        })
      );
    }

    const dexMap = getPokemonMapForGame(input.game);

    if (dexMap === undefined) {
      return yield* Effect.fail(
        new UnknownGameError({
          availableGames: listAllGames().map((item) => item.slug),
          game: input.game,
        })
      );
    }

    const seen = new Set<string>();

    for (const member of input.members) {
      if (seen.has(member.slug)) {
        return yield* Effect.fail(
          new InvalidTeamError({
            reason: `Duplicate Pokémon slug "${member.slug}" in team.`,
          })
        );
      }

      seen.add(member.slug);

      if (!dexMap.has(member.slug)) {
        return yield* Effect.fail(
          new UnknownPokemonError({
            game: input.game,
            slug: member.slug,
          })
        );
      }
    }

    const analysis = analyzeTeamForGame(input.game, input.members);

    if (analysis === undefined) {
      return yield* Effect.fail(
        new InvalidTeamError({
          reason: `Unable to analyze team for game "${input.game}".`,
        })
      );
    }

    return analysis;
  }),
  schemas: { input: ValidateInput },
});

const RecordAnalysisInput = Schema.Struct({
  game: Schema.String,
  memberCount: Schema.Int,
  surface: Schema.String,
});

const recordAnalysisEvent = createEffectLogic({
  effect: Effect.fnUntraced(function* recordEvent({ input }) {
    const sink = yield* EventSink;
    const now = yield* Clock.currentTimeMillis;

    yield* sink.record({
      game: input.game,
      kind: "team.analyzed",
      memberCount: input.memberCount,
      surface: input.surface,
      timestampMs: now,
    });

    return true;
  }),
  schemas: { input: RecordAnalysisInput },
});

export const analyzeTeamMachine = setupEffect({
  actors: { recordAnalysisEvent, validateAndAnalyze },
  schemas: {
    context: types<AnalysisContext>(),
    input: Schema.Struct({
      game: Schema.String,
      members: Schema.Array(TeamMemberSpec),
      surface: Schema.String,
    }),
  },
}).createMachine({
  context: ({ input }) => ({
    analysis: undefined,
    game: input.game,
    members: input.members,
    outcome: undefined,
    surface: input.surface,
  }),
  initial: "validating",
  output: ({ context }) => context.outcome,
  states: {
    analyzed: { type: "final" },
    recording: {
      invoke: {
        input: ({ context }) => ({
          game: context.game,
          memberCount: context.analysis?.memberCount ?? 0,
          surface: context.surface,
        }),
        onDone: {
          context: ({ context }) => ({
            outcome:
              context.analysis === undefined
                ? context.outcome
                : analysisOutcome.Analyzed({ analysis: context.analysis }),
          }),
          target: "analyzed",
        },
        onError: {
          context: ({ context }) => ({
            outcome:
              context.analysis === undefined
                ? context.outcome
                : analysisOutcome.Analyzed({ analysis: context.analysis }),
          }),
          target: "analyzed",
        },
        src: "recordAnalysisEvent",
      },
    },
    rejected: { type: "final" },
    validating: {
      invoke: {
        input: ({ context }) => ({
          game: context.game,
          members: context.members,
        }),
        onDone: {
          context: ({ event }) => ({
            analysis: event.output,
          }),
          target: "recording",
        },
        onError: {
          context: ({ event }) => ({
            outcome: analysisOutcome.Rejected({ cause: event.error.cause }),
          }),
          target: "rejected",
        },
        src: "validateAndAnalyze",
      },
    },
  },
});

export const runAnalyzeTeamMachine = Effect.fn("runAnalyzeTeamMachine")(
  function* runAnalyzeTeamMachine(input: {
    readonly game: string;
    readonly members: readonly TeamMemberSpecValue[];
    readonly surface: string;
  }) {
    const actor = yield* createEffectActor(analyzeTeamMachine, { input });
    yield* watchActor("analyzeTeamMachine", actor);
    // @effect-diagnostics-next-line anyUnknownInErrorContext:off -- XState machine ErrorFrom is unknown by design; domain failures route through the rejected state and orDie closes actor defects.
    const outcome = yield* join(actor).pipe(Effect.orDie);

    if (outcome === undefined) {
      return yield* Effect.die(
        new Error("analyzeTeamMachine completed without an outcome")
      );
    }

    return yield* analysisOutcome.$match(outcome, {
      Analyzed: ({ analysis }) => Effect.succeed(analysis),
      Rejected: ({ cause }) => Effect.failCause(cause),
    });
  },
  Effect.scoped
);
