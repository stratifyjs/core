import type { FastifyInstance } from "fastify";
import type { Container } from "../container/container";
import { resolveAdapterMap } from "../fastify/adapters";
import type { AdapterCache, AdapterMap } from "../fastify/adapters.types";
import { resolveProviderMap } from "../modules/module";
import type { ModuleContext } from "../modules/module.types";
import type { ProvidersMap } from "../providers/providers.types";
import { AppHooksBuilder } from "./application-hooks-builder";
import type {
  AppHooksConfig,
  AppHooksOptions,
  HttpHooksConfig,
  HttpHooksOptions,
} from "./hooks.types";
import { HttpHooksBuilder } from "./http-hooks-builder";

export function createHooks<
  Providers extends ProvidersMap,
  Adaps extends AdapterMap,
>(
  options: HttpHooksOptions<Providers, Adaps>,
): HttpHooksConfig<Providers, Adaps>;

export function createHooks<
  Providers extends ProvidersMap,
  Adaps extends AdapterMap,
>(options: AppHooksOptions<Providers, Adaps>): AppHooksConfig<Providers, Adaps>;

export function createHooks<
  Providers extends ProvidersMap,
  Adaps extends AdapterMap,
>(
  options:
    | HttpHooksOptions<Providers, Adaps>
    | AppHooksOptions<Providers, Adaps>,
) {
  const { type, deps = {}, name = "unknown", adaps = {}, build } = options;

  return {
    type,
    deps,
    adaps,
    name,
    build,
    async register(
      fastify: FastifyInstance,
      container: Container,
      ctx: ModuleContext,
      cache: AdapterCache,
    ) {
      const providerMap = await resolveProviderMap(
        container,
        deps as never,
        ctx,
      );
      const adapsMap = await resolveAdapterMap(fastify, adaps as never, cache);
      const hookBuilder =
        type === "http"
          ? new HttpHooksBuilder(ctx.name)
          : new AppHooksBuilder(ctx.name);

      // biome-ignore lint/suspicious/noExplicitAny: Intentional generic type erasure.
      await (build as any)({
        builder: hookBuilder,
        deps: providerMap,
        adaps: adapsMap,
      });

      for (const [name, handlers] of Object.entries(hookBuilder.getHooks())) {
        for (const handler of handlers) {
          fastify.addHook(name as never, handler);
        }
      }
    },
  };
}
