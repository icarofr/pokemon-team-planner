import { SavedTeamNotFoundError, TeamVault } from "@poketeam/core";
import type { SaveTeamInput, SavedTeamValue } from "@poketeam/core";
import { DateTime, Effect, Layer, Ref } from "effect";

interface MemoryVaultState {
  readonly nextId: number;
  readonly records: ReadonlyMap<string, SavedTeamValue>;
}

const initialSeedTeams: readonly SavedTeamValue[] = [
  {
    createdAtIso: "2026-01-01T00:00:00.000Z",
    game: "sv",
    id: "team_paldea_starter_trio",
    members: [
      { slug: "meowscarada" },
      { slug: "skeledirge" },
      { slug: "quaquaval" },
      { slug: "tinkaton" },
      { slug: "clodsire" },
      { slug: "baxcalibur" },
    ],
    notes: "Balanced Paldea story squad covering all 18 types.",
    shareHash:
      "#sv+meowscarada+skeledirge+quaquaval+tinkaton+clodsire+baxcalibur",
    title: "Paldea Story Core",
  },
  {
    createdAtIso: "2026-01-02T00:00:00.000Z",
    game: "rse",
    id: "team_hoenn_champions",
    members: [
      { slug: "swampert" },
      { slug: "gardevoir" },
      { slug: "breloom" },
      { slug: "manectric" },
      { slug: "flygon" },
      { slug: "aggron" },
    ],
    notes: "Classic Hoenn playthrough with full HM support.",
    shareHash: "#rse+swampert+gardevoir+breloom+manectric+flygon+aggron",
    title: "Hoenn Run",
  },
];

const buildSavedRecord = (
  id: string,
  createdAtIso: string,
  input: SaveTeamInput
): SavedTeamValue => {
  const base: SavedTeamValue = {
    createdAtIso,
    game: input.game,
    id,
    members: input.members,
    shareHash: input.shareHash,
    title: input.title,
  };

  return input.notes === undefined ? base : { ...base, notes: input.notes };
};

export const makeMemoryTeamVault = Effect.fnUntraced(function* makeVault(
  seed: readonly SavedTeamValue[] = []
) {
  const ref = yield* Ref.make<MemoryVaultState>({
    nextId: seed.length + 1,
    records: new Map(seed.map((team) => [team.id, team])),
  });

  const save = Effect.fn("TeamVault.memory.save")(function* save(
    input: SaveTeamInput
  ) {
    const now = yield* DateTime.now;
    const createdAtIso = DateTime.formatIso(now);

    return yield* Ref.modify(ref, (state) => {
      const id = `team_${String(state.nextId)}`;
      const record = buildSavedRecord(id, createdAtIso, input);
      const nextRecords = new Map([...state.records, [id, record]]);

      return [
        record,
        { nextId: state.nextId + 1, records: nextRecords },
      ] as const;
    });
  });

  const get = Effect.fn("TeamVault.memory.get")(function* get(id: string) {
    const state = yield* Ref.get(ref);
    const found = state.records.get(id);

    if (found === undefined) {
      return yield* Effect.fail(new SavedTeamNotFoundError({ id }));
    }

    return found;
  });

  const list = Effect.fn("TeamVault.memory.list")(function* list(
    game?: string
  ) {
    const state = yield* Ref.get(ref);
    const all = [...state.records.values()];

    return game === undefined ? all : all.filter((item) => item.game === game);
  });

  const remove = Effect.fn("TeamVault.memory.delete")(function* remove(
    id: string
  ) {
    const removed = yield* Ref.modify(ref, (state) => {
      if (!state.records.has(id)) {
        return [false, state] as const;
      }

      const nextRecords = new Map(
        [...state.records].filter(([key]) => key !== id)
      );

      return [true, { ...state, records: nextRecords }] as const;
    });

    if (!removed) {
      return yield* Effect.fail(new SavedTeamNotFoundError({ id }));
    }

    return yield* Effect.void;
  });

  return { delete: remove, get, list, save } as const;
});

export const memoryTeamVaultLayer = (seed: readonly SavedTeamValue[] = []) =>
  Layer.effect(TeamVault, makeMemoryTeamVault(seed));

export const seededMemoryTeamVaultLayer =
  memoryTeamVaultLayer(initialSeedTeams);
