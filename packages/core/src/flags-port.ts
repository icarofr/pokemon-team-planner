import { Context, Schema } from "effect";
import type { Effect } from "effect";

import type { UnknownFlagError } from "./schema.js";

export const FlagDeclaration = Schema.Struct({
  defaultValue: Schema.Boolean,
  description: Schema.NonEmptyString,
  name: Schema.NonEmptyString,
  owner: Schema.NonEmptyString,
  removeAfter: Schema.NonEmptyString,
});

export type FlagDeclarationValue = typeof FlagDeclaration.Type;

export const PLANNER_FLAGS: readonly FlagDeclarationValue[] = [
  {
    defaultValue: true,
    description:
      "Prefer type-diverse species when randomizing a party of up to six Pokémon.",
    name: "smartRandomizer",
    owner: "planner-core",
    removeAfter: "2027-06-01",
  },
];

export const FLAG_BY_NAME: ReadonlyMap<string, FlagDeclarationValue> = new Map(
  PLANNER_FLAGS.map((flag) => [flag.name, flag])
);

export class FeatureFlags extends Context.Service<
  FeatureFlags,
  {
    readonly get: (
      name: string,
      subject?: string
    ) => Effect.Effect<boolean, UnknownFlagError>;
    readonly list: () => Effect.Effect<readonly FlagDeclarationValue[]>;
  }
>()("@poketeam/core/flags-port/FeatureFlags") {}
