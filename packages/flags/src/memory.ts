import {
  FeatureFlags,
  FLAG_BY_NAME,
  PLANNER_FLAGS,
  UnknownFlagError,
} from "@poketeam/core";
import { Effect, Layer, Option, Ref, Schema } from "effect";

const FlagsJson = Schema.fromJsonString(
  Schema.Record(Schema.String, Schema.Boolean)
);

const decodeFlagsJson = Schema.decodeUnknownOption(FlagsJson);

export const parseFlagOverrides = (
  raw: string
): ReadonlyMap<string, boolean> => {
  const trimmed = raw.trim();

  if (trimmed.length === 0) {
    return new Map();
  }

  const parsedJson = decodeFlagsJson(trimmed);

  if (Option.isSome(parsedJson)) {
    return new Map(Object.entries(parsedJson.value));
  }

  const entries: (readonly [string, boolean])[] = [];

  for (const pair of trimmed.split(",")) {
    const [rawKey, rawValue] = pair.split("=");
    const key = rawKey?.trim() ?? "";
    const value = rawValue?.trim().toLowerCase() ?? "";

    if (key.length > 0 && (value === "true" || value === "false")) {
      entries.push([key, value === "true"]);
    }
  }

  return new Map(entries);
};

export const makeMemoryFlags = Effect.fnUntraced(function* makeFlags(
  initialOverrides: ReadonlyMap<string, boolean> = new Map()
) {
  const overridesRef = yield* Ref.make(new Map(initialOverrides));

  const get = Effect.fn("Flags.memory.get")(function* get(name: string) {
    const declaration = FLAG_BY_NAME.get(name);

    if (declaration === undefined) {
      return yield* new UnknownFlagError({ flag: name });
    }

    const overrides = yield* Ref.get(overridesRef);

    return overrides.get(name) ?? declaration.defaultValue;
  });

  const list = Effect.fn("Flags.memory.list")(() =>
    Effect.succeed(PLANNER_FLAGS)
  );

  const set = Effect.fn("Flags.memory.set")(function* set(
    name: string,
    enabled: boolean
  ) {
    if (!FLAG_BY_NAME.has(name)) {
      return yield* new UnknownFlagError({ flag: name });
    }

    return yield* Ref.update(
      overridesRef,
      (current) => new Map([...current, [name, enabled]])
    );
  });

  return {
    get,
    layer: Layer.succeed(FeatureFlags, { get, list }),
    list,
    set,
  } as const;
});

export const memoryFlagsLayer = (
  initialOverrides: ReadonlyMap<string, boolean> = new Map()
) =>
  Layer.effect(
    FeatureFlags,
    Effect.map(makeMemoryFlags(initialOverrides), ({ get, list }) => ({
      get,
      list,
    }))
  );
