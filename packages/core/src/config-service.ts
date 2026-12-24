import { Config, Context, Effect, Layer } from "effect";

type ConfigMap = Record<string, Config.Config<unknown>>;

export type ConfigValues<Fields extends ConfigMap> = {
  readonly [Key in keyof Fields]: Config.Success<Fields[Key]>;
};

export type ServiceClass<
  Self,
  Id extends string,
  Service,
> = Context.ServiceClass<Self, Id, Service> & {
  readonly configLayer: (input: Service) => Layer.Layer<Self>;
  readonly layer: Layer.Layer<Self, Config.ConfigError>;
};

const Service =
  <Self>() =>
  <const Id extends string, const Fields extends ConfigMap>(
    id: Id,
    fields: Fields
  ): ServiceClass<Self, Id, ConfigValues<Fields>> => {
    // @effect-diagnostics-next-line classSelfMismatch:off -- Generic ConfigService factory receives Self from the caller subclass.
    class ConfigTag extends Context.Service<Self, ConfigValues<Fields>>()(id) {
      static configLayer(input: ConfigValues<Fields>): Layer.Layer<Self> {
        return Layer.succeed(this, input);
      }

      static get layer(): Layer.Layer<Self, Config.ConfigError> {
        return Layer.effect(
          this,
          Effect.gen(function* makeConfig() {
            // SAFETY: Config.all over a Record<string, Config> produces ConfigValues<Fields>.
            // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- Config.all conditional return type cannot be evaluated generically.
            const parsed = (yield* Config.all(fields)) as ConfigValues<Fields>;

            return parsed;
          })
        );
      }
    }

    return ConfigTag;
  };

export const ConfigService = { Service } as const;
