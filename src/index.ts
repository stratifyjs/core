import Fastify, {
  type FastifyInstance,
  type FastifyServerOptions,
} from "fastify";

export * from "./controllers";
export * from "./fastify";
export * from "./hooks";
export * from "./modules";
export * from "./providers";

import { Container } from "./container/container";
import {
  STRATIFY_ERR_CONFLICTING_APP_OPTIONS,
  STRATIFY_ERR_DUPLICATE_MODULE_NAME,
  STRATIFY_ERR_DUPLICATE_PROVIDER_NAME,
} from "./errors";
import { getModuleId, registerModule } from "./modules/module";
import type { ModuleAny } from "./modules/module.types";
import { validateModuleBindings } from "./modules/validate-bindings";
import { describeTree } from "./printer/describe-tree";
import { getProviderId } from "./providers/providers";
import type {
  BaseProviderDepsMap,
  ProviderAny,
  ProviderDef,
} from "./providers/providers.types";

export interface CreateAppOptions {
  root: ModuleAny;
  fastifyInstance?: FastifyInstance;
  serverOptions?: FastifyServerOptions;
  overrides?: ProviderAny[];
}

export interface IocContainer {
  get<ProviderDepsMap extends BaseProviderDepsMap, Value>(
    provider: ProviderDef<ProviderDepsMap, Value>,
  ): Promise<Value>;
  get<Value = unknown>(providerName: string): Promise<Value>;
}

declare module "fastify" {
  export interface FastifyInstance {
    describeTree: () => string;
    ioc: IocContainer;
  }
}

type InstancesMap = Map<string, string>;

class ApplicationIocContainer implements IocContainer {
  constructor(private readonly container: Container) {}

  get<ProviderDepsMap extends BaseProviderDepsMap, Value>(
    provider: ProviderDef<ProviderDepsMap, Value>,
  ): Promise<Value>;
  get<Value = unknown>(providerName: string): Promise<Value>;
  async get(providerOrName: ProviderAny | string): Promise<unknown> {
    return this.container.getRegistered(providerOrName);
  }
}

export async function createApp({
  fastifyInstance,
  serverOptions,
  root,
  overrides = [],
}: CreateAppOptions): Promise<FastifyInstance> {
  if (fastifyInstance && serverOptions) {
    throw new STRATIFY_ERR_CONFLICTING_APP_OPTIONS();
  }
  const overrideMap = new Map<string, ProviderAny>();
  for (const p of overrides) {
    overrideMap.set(p.name, p);
  }

  const moduleNameToId: InstancesMap = new Map();
  const providerNameToId: InstancesMap = new Map();

  const declaredProviders = new Set<ProviderAny>();
  walkModules(root, (module) => {
    ensureModuleNameUnicity(moduleNameToId, module);
    for (const provider of moduleDependencies(module)) {
      walkProviders(provider, declaredProviders, (definition) =>
        ensureProviderNameUnicity(providerNameToId, definition),
      );
    }
    validateModuleBindings(module, overrideMap);
  });

  const container = new Container(overrideMap);
  const effectiveNames: InstancesMap = new Map();
  walkModules(root, (module) => {
    container.registerGraph(
      moduleDependencies(module),
      { name: module.name, bindings: module.bindings },
      (provider) => ensureProviderNameUnicity(effectiveNames, provider),
    );
  });

  const fastify = fastifyInstance ?? Fastify(serverOptions);
  try {
    // Establish cleanup before registration can expose provider resources.
    fastify.addHook("onClose", async () => container.close(fastify));
    fastify.decorate("ioc", new ApplicationIocContainer(container));

    await registerModule(fastify, root, container);

    fastify.addHook("onReady", async () => container.ready(fastify));
    fastify.decorate("describeTree", () => describeTree(root));
    await fastify.ready();

    return fastify;
  } catch (startupError) {
    const cleanupErrors: unknown[] = [];
    if (!fastifyInstance) {
      try {
        await fastify.close();
      } catch (error) {
        cleanupErrors.push(error);
      }
    }
    // Fastify may fail before running its close hooks. Roll back the
    // container independently, also when Fastify belongs to the caller.
    // Container.close is idempotent even if cleanup previously failed.
    try {
      await container.close(fastify);
    } catch (error) {
      if (!cleanupErrors.includes(error)) {
        cleanupErrors.push(error);
      }
    }
    if (cleanupErrors.length > 0) {
      throw new AggregateError(
        [startupError, ...cleanupErrors],
        "Application startup and rollback failed.",
        { cause: startupError },
      );
    }
    throw startupError;
  }
}

function walkModules(m: ModuleAny, visit: (m: ModuleAny) => void): void {
  visit(m);
  for (const s of m.subModules) {
    walkModules(s, visit);
  }
}

function moduleDependencies(module: ModuleAny): ProviderAny[] {
  // Use the same traversal order as registerModule.
  return [...module.hooks, ...module.installers, ...module.controllers].flatMap(
    (config) => Object.values<ProviderAny>(config.deps),
  );
}

function walkProviders(
  provider: ProviderAny,
  visited: Set<ProviderAny>,
  visit: (provider: ProviderAny) => void,
): void {
  if (visited.has(provider)) {
    return;
  }
  visited.add(provider);
  visit(provider);
  for (const dependency of Object.values<ProviderAny>(provider.deps)) {
    walkProviders(dependency, visited, visit);
  }
}

function ensureModuleNameUnicity(map: InstancesMap, mod: ModuleAny): void {
  const id = getModuleId(mod);
  const existing = map.get(mod.name);
  if (!existing) {
    map.set(mod.name, id);
    return;
  }
  if (existing !== id) {
    throw new STRATIFY_ERR_DUPLICATE_MODULE_NAME(mod.name, existing, id);
  }
}

function ensureProviderNameUnicity(map: InstancesMap, p: ProviderAny): void {
  const id = getProviderId(p);
  const existing = map.get(p.name);
  if (!existing) {
    map.set(p.name, id);
    return;
  }

  if (existing !== id) {
    throw new STRATIFY_ERR_DUPLICATE_PROVIDER_NAME(p.name, existing, id);
  }
}
