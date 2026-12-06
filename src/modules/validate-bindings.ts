import type { ProviderAny } from "../providers/providers.types";
import type { ModuleAny } from "./module.types";

export function validateModuleBindings(
  mod: ModuleAny,
  overrides: ReadonlyMap<string, ProviderAny>,
): void {
  if (mod.bindings.length === 0) {
    return;
  }

  const unmatchedBindings = new Set(mod.bindings);
  const bindingsByName = new Map<string, ProviderAny>();
  for (const binding of mod.bindings) {
    // Match the container's first matching binding, even for duplicate names.
    if (!bindingsByName.has(binding.name)) {
      bindingsByName.set(binding.name, binding);
    }
  }

  const roots = [...mod.hooks, ...mod.installers, ...mod.controllers].flatMap(
    (config) => Object.values<ProviderAny>(config.deps),
  );

  function visitGraph(graphOverrides?: ReadonlyMap<string, ProviderAny>): void {
    const pending = [...roots];
    const visited = new Set<ProviderAny>();

    for (
      let dependency = pending.pop();
      dependency !== undefined;
      dependency = pending.pop()
    ) {
      let provider = dependency;
      if (dependency.isContract) {
        const binding = bindingsByName.get(dependency.name);
        // Missing bindings remain the container's responsibility. A contract
        // is not a concrete implementation, even if its name matches.
        if (!binding || binding.isContract) {
          continue;
        }
        unmatchedBindings.delete(binding);
        if (unmatchedBindings.size === 0) {
          return;
        }
        provider = binding;
      }

      provider = graphOverrides?.get(provider.name) ?? provider;
      if (visited.has(provider)) {
        continue;
      }

      visited.add(provider);
      for (const dep of Object.values<ProviderAny>(provider.deps)) {
        pending.push(dep);
      }
    }
  }

  // A test override may bypass production bindings or introduce new contract
  // dependencies. Count bindings reachable in either graph, not instances.
  visitGraph();
  if (unmatchedBindings.size > 0 && overrides.size > 0) {
    visitGraph(overrides);
  }

  if (unmatchedBindings.size === 0) {
    return;
  }

  const diagnostics = [...unmatchedBindings].map((binding) => {
    const name = JSON.stringify(binding.name);
    if (binding.isContract) {
      return `  - ${name}: is a contract; bind a concrete provider instead.`;
    }
    if (bindingsByName.get(binding.name) !== binding) {
      return `  - ${name}: shadowed by an earlier binding with the same name.`;
    }
    return `  - ${name}: no matching contract dependency found.`;
  });

  throw new Error(
    [
      `Invalid bindings in module ${JSON.stringify(mod.name)}:`,
      ...diagnostics,
      "Bindings must implement contracts reachable from the module's controllers, hooks, installers or provider dependencies.",
      "To fix: inject a matching contract or remove the unused binding and inject the concrete provider directly.",
    ].join("\n"),
  );
}
