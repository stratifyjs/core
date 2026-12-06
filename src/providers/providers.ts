import { Container } from "../container/container";
import {
  STRATIFY_ERR_INVALID_DEPENDENCY_REPLACEMENT,
  STRATIFY_ERR_LIFECYCLE_CONTRACT_DEPENDENCIES,
  STRATIFY_ERR_PROVIDER_SELF_DEPENDENCY,
} from "../errors";
import type { ModuleContext } from "../modules/module.types";
import { deepClone } from "../utils/deep-clone";
import type {
  BaseProviderDepsMap,
  ProviderAny,
  ProviderContract,
  ProviderDef,
  ProviderOptions,
  ProvidersMap,
} from "./providers.types";

const kProviderId = Symbol("fastify-di:providerId");
let __seq = 0;
const nextId = () => `p${++__seq}`;

/**
 * This is not a predictible id.
 */
export function getProviderId(provider: ProviderAny): string {
  return (provider as never)[kProviderId];
}

export function contract<Value>(name: string) {
  const provider = createProvider({
    name,
    expose: () => undefined as Value,
  });

  provider.isContract = true;

  return provider as ProviderContract<Value>;
}

export function createProvider<
  const ProviderDepsMap extends BaseProviderDepsMap,
  Value,
>(
  def: ProviderOptions<ProviderDepsMap, Value>,
): ProviderDef<ProviderDepsMap, Value> {
  const self: ProviderDef<ProviderDepsMap, Value> = {
    name: def.name,
    deps: (def.deps ?? {}) as ProviderDepsMap,
    expose: def.expose,
    onReady: def.onReady,
    onClose: def.onClose,
    isContract: false,
    resolve: async () =>
      new Container().get(self, {
        name: `self-resolution:${def.name}`,
        bindings: [],
      }),
    withProviders(updater: (existingDeps: ProviderDepsMap) => ProviderDepsMap) {
      const originalNames = Object.entries<ProviderAny>(self.deps).map(
        ([key, dependency]) => ({ key, name: dependency.name }),
      );
      // The updater receives detached definitions so it cannot mutate the
      // original dependency graph through its argument. Remember which
      // definitions are snapshots, rather than newly selected providers.
      const snapshot = deepClone(self.deps);
      const originals = new Map<ProviderAny, ProviderAny>();
      for (const [key, dependency] of Object.entries<ProviderAny>(self.deps)) {
        originals.set(snapshot[key], dependency);
      }
      const updated = updater(snapshot);
      const deps = { ...updated };
      const replacements = new Map(Object.entries<ProviderAny>(updated));

      for (const { key, name } of originalNames) {
        const replacement = replacements.get(key);
        if (replacement?.name !== name) {
          const received = replacement
            ? `"${replacement.name}"`
            : "no provider";
          throw new STRATIFY_ERR_INVALID_DEPENDENCY_REPLACEMENT(
            self.name,
            key,
            name,
            received,
          );
        }
      }

      // Returning a snapshot selects the original object, not a cloned
      // provider (whose identity and resolution closures would disagree).
      for (const [key, replacement] of replacements) {
        const original = originals.get(replacement);
        if (original) {
          Object.assign(deps, { [key]: original });
        }
      }

      return createProvider<ProviderDepsMap, Value>({
        ...self,
        deps,
      });
    },
  };

  ensureNoSelfDependency(self);
  ensureNoContractsDepsWithHooks(self as ProviderAny);

  Object.defineProperty(self, kProviderId, {
    value: nextId(),
    enumerable: false,
  });

  return self;
}

export async function resolveDeps(
  container: Container,
  prov: ProviderAny,
  ctx: ModuleContext,
) {
  const deps = prov.deps;
  const out: Record<string, unknown> = {};
  for (const [k, p] of Object.entries(deps)) {
    out[k] = await container.get(p as ProviderAny, ctx);
  }

  return out;
}

function ensureNoSelfDependency(provider: {
  name: string;
  deps: BaseProviderDepsMap;
}): void {
  for (const dependency of Object.values(provider.deps)) {
    if (dependency.name === provider.name) {
      throw new STRATIFY_ERR_PROVIDER_SELF_DEPENDENCY(provider.name);
    }
  }
}

function ensureNoContractsDepsWithHooks(
  provider: ProviderDef<ProvidersMap, unknown>,
) {
  const hasContractDeps = Object.values(provider.deps).some(
    (dep) => dep.isContract,
  );
  const hasHooks = provider.onReady || provider.onClose;
  if (hasContractDeps && hasHooks) {
    const contracts = Object.values(provider.deps)
      .filter((d) => d.isContract)
      .map((d) => `"${d.name}"`)
      .join(", ");

    const hooks: string[] = [];
    if (provider.onReady) hooks.push("onReady");
    if (provider.onClose) hooks.push("onClose");

    throw new STRATIFY_ERR_LIFECYCLE_CONTRACT_DEPENDENCIES(
      provider.name,
      hooks.join(", "),
      contracts,
    );
  }
}
