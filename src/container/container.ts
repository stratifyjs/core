import type { FastifyInstance } from "fastify";
import {
  STRATIFY_ERR_AMBIGUOUS_PROVIDER,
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
  ): Promise<Value> {
    let value = this.singletons.get(provider) as Promise<Value> | undefined;
    if (!value) {
      value = this.instantiate(provider, ctx);
      this.singletons.set(provider, value);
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

  async close(fastify: FastifyInstance): Promise<void> {
    for (const { provider, deps, value } of [
      ...this.acquired.values(),
    ].reverse()) {
      await provider.onClose?.({ fastify, deps, value });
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
      depsObj[k] = await this.get(p, ctx);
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
