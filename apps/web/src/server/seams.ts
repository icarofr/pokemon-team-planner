import { eventsOffLayer } from "@poketeam/core/events-off";
import { teamVaultOffLayer } from "@poketeam/core/team-vault-off";
import { memoryEventsLayer } from "@poketeam/events/memory";
import { memoryFlagsLayer } from "@poketeam/flags/memory";
import { Config, Effect, Layer, Option, Schema } from "effect";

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

export const serverCartridgesLayer = Layer.unwrap(
  Effect.gen(function* buildServerCartridges() {
    const eventsEnabled = yield* Config.Boolean("EVENTS_ENABLED").pipe(
      Config.withDefault(false),
      Effect.orElseSucceed(() => false)
    );

    const rawOverrides = yield* Config.String("POKETEAM_FLAGS_OVERRIDES").pipe(
      Config.withDefault(""),
      Effect.orElseSucceed(() => "")
    );

    const overrides = parseFlagOverrides(rawOverrides);

    return Layer.mergeAll(
      teamVaultOffLayer,
      eventsEnabled ? memoryEventsLayer : eventsOffLayer,
      memoryFlagsLayer(overrides)
    );
  })
);
