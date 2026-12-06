import type { FastifyInstance } from "fastify";
import {
  STRATIFY_ERR_AMBIGUOUS_PROVIDER,
  STRATIFY_ERR_CONTAINER_CLOSING,
  STRATIFY_ERR_MISSING_CONTRACT_BINDING,
  STRATIFY_ERR_PROVIDER_NOT_REGISTERED,
} from "../errors";
import type { ModuleContext } from "../modules/module.types";
import type {
  BaseProviderDepsMap,
  DepValues,
  ProviderAny,
  ProviderDef,
} from "../providers/providers.types";

type ProviderSelections = Map<ProviderAny, ModuleContext>;

type AcquiredProvider = {
  provider: ProviderAny;
  deps: Record<string, unknown>;
  value: unknown;
};

export class Container {
  private singletons = new WeakMap<object, Promise<unknown>>();
  private readonly byDefinition = new Map<ProviderAny, ProviderSelections>();
  private readonly byName = new Map<string, ProviderSelections>();
  // Successful exposures are recorded after their dependencies, independent
  // of whether the requested definition was a contract or an override.
  private readonly acquired = new Map<ProviderAny, AcquiredProvider>();
  private readonly pending = new Set<Promise<unknown>>();
  private closePromise?: Promise<void>;

  constructor(
    private readonly overrides: ReadonlyMap<string, ProviderAny> = new Map(),
  ) {}

  registerGraph(
    roots: ProviderAny[],
    ctx: ModuleContext,
    visitDefinition: (provider: ProviderAny) => void,
  ): void {
    const visited = new Set<ProviderAny>();
    const visit = (definition: ProviderAny) => {
      visitDefinition(definition);
      const { provider, binding } = this.selectProvider(definition, ctx);
      this.registerSelection(definition, provider, ctx);
      if (binding) {
        this.registerSelection(binding, provider, ctx);
      }
      this.registerSelection(provider, provider, ctx);
      if (visited.has(provider)) {
        return;
      }
      visited.add(provider);
      for (const dependency of Object.values<ProviderAny>(provider.deps)) {
        visit(dependency);
      }
    };
    for (const definition of roots) {
      visit(definition);
    }
  }

  private registerSelection(
    alias: ProviderAny,
    provider: ProviderAny,
    ctx: ModuleContext,
  ): void {
    const add = <Key>(index: Map<Key, ProviderSelections>, key: Key) => {
      let candidates = index.get(key);
      if (!candidates) {
        candidates = new Map();
        index.set(key, candidates);
      }
      if (!candidates.has(provider)) {
        candidates.set(provider, ctx);
      }
    };
    add(this.byDefinition, alias);
    add(this.byName, alias.name);
  }

  async getRegistered(providerOrName: ProviderAny | string): Promise<unknown> {
    const name =
      typeof providerOrName === "string" ? providerOrName : providerOrName.name;
    const candidates =
      typeof providerOrName === "string"
        ? this.byName.get(providerOrName)
        : this.byDefinition.get(providerOrName);
    if (!candidates || candidates.size === 0) {
      throw new STRATIFY_ERR_PROVIDER_NOT_REGISTERED(name);
    }
    if (candidates.size > 1) {
      throw new STRATIFY_ERR_AMBIGUOUS_PROVIDER(name);
    }
    for (const [provider, ctx] of candidates) {
      return this.getSelected(provider, ctx);
    }
  }

  async get<ProviderDepsMap extends BaseProviderDepsMap, Value>(
    prov: ProviderDef<ProviderDepsMap, Value>,
    ctx: ModuleContext,
  ): Promise<Value> {
    const { provider } = this.selectProvider(prov, ctx);
    return this.getSelected(provider, ctx);
  }

  private async getSelected<ProviderDepsMap extends BaseProviderDepsMap, Value>(
    provider: ProviderDef<ProviderDepsMap, Value>,
    ctx: ModuleContext,
    instantiatingDependency = false,
  ): Promise<Value> {
    let value = this.singletons.get(provider) as Promise<Value> | undefined;
    if (!value) {
      if (this.closePromise && !instantiatingDependency) {
        throw new STRATIFY_ERR_CONTAINER_CLOSING(provider.name);
      }
      value = this.instantiate(provider, ctx);
      this.singletons.set(provider, value);
      const pending = value;
      this.pending.add(pending);
      // Observe settlement for shutdown bookkeeping, without replacing the
      // cached promise or turning a rejection into a successful resolution.
      void pending.then(
        () => this.pending.delete(pending),
        () => this.pending.delete(pending),
      );
    }

    return value;
  }

  async ready(fastify: FastifyInstance): Promise<void> {
    // A ready callback can acquire further registered providers. Map iteration
    // includes those successful acquisitions without resolving inactive nodes.
    for (const { provider, deps, value } of this.acquired.values()) {
      await provider.onReady?.({ fastify, deps, value });
    }
  }

  close(fastify: FastifyInstance): Promise<void> {
    this.closePromise ??= this.dispose(fastify);
    return this.closePromise;
  }

  private async dispose(fastify: FastifyInstance): Promise<void> {
    // Do not start another acquisition during shutdown. Let already-started
    // acquisitions settle, including any remaining transitive dependencies.
    await Promise.allSettled([...this.pending]);
    const errors: unknown[] = [];
    for (const { provider, deps, value } of [
      ...this.acquired.values(),
    ].reverse()) {
      try {
        await provider.onClose?.({ fastify, deps, value });
      } catch (error) {
        errors.push(error);
      } finally {
        this.singletons.delete(provider);
        this.acquired.delete(provider);
      }
    }
    this.singletons = new WeakMap();
    if (errors.length === 1 && errors[0] instanceof Error) {
      throw errors[0];
    }
    if (errors.length > 0) {
      throw new AggregateError(errors, "Provider shutdown failed.");
    }
  }

  private async instantiate<ProviderDepsMap extends BaseProviderDepsMap, Value>(
    provider: ProviderDef<ProviderDepsMap, Value>,
    ctx: ModuleContext,
  ): Promise<Value> {
    const depsEntries = Object.entries(provider.deps) as [
      string,
      ProviderAny,
    ][];

    const depsObj: Record<string, unknown> = {};
    for (const [k, p] of depsEntries) {
      const { provider: dependency } = this.selectProvider(p, ctx);
      depsObj[k] = await this.getSelected(dependency, ctx, true);
    }

    const value = await provider.expose(depsObj as DepValues<ProviderDepsMap>);
    this.acquired.set(provider, { provider, deps: depsObj, value });
    return value;
  }

  private selectProvider<ProviderDepsMap extends BaseProviderDepsMap, Value>(
    prov: ProviderDef<ProviderDepsMap, Value>,
    ctx: ModuleContext,
  ): { provider: ProviderDef<ProviderDepsMap, Value>; binding?: ProviderAny } {
    let provider = prov;
    let binding: ProviderAny | undefined;

    if (provider.isContract) {
      binding = ctx.bindings.find((p) => p.name === provider.name);
      if (!binding) {
        throw new STRATIFY_ERR_MISSING_CONTRACT_BINDING(prov.name, ctx.name);
      }
      provider = binding;
    }

    const override = this.overrides.get(provider.name);
    if (override) {
      provider = override;
    }

    return { provider, binding };
  }
}
