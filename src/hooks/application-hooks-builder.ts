import {
  ensureAsyncCallback,
  ensureSyncCallback,
} from "../utils/ensure-async-callback";
import type { AppHookMap, AppHookName } from "./hooks.types";

export class AppHooksBuilder {
  private readonly hooks: AppHookMap = {
    onReady: [],
    onClose: [],
    onListen: [],
    onRoute: [],
    onRegister: [],
    preClose: [],
  };

  constructor(private readonly moduleName: string) {}

  addHook<T extends AppHookName>(
    name: T,
    handler: AppHookMap[NoInfer<T>][number],
  ): this {
    this.validateHook(name, handler);
    this.hooks[name].push(handler as never);
    return this;
  }

  // The empty tuple alternative makes TypeScript check each array literal
  // element instead of inferring a common void-returning function type.
  addHooks<T extends AppHookName>(
    name: T,
    handlers: AppHookMap[NoInfer<T>] | [],
  ): this {
    for (const [i, handler] of handlers.entries()) {
      this.validateHook(name, handler, `[${i}]`);
    }
    for (const handler of handlers) {
      this.hooks[name].push(handler as never);
    }
    return this;
  }

  private validateHook(
    name: AppHookName,
    handler: AppHookMap[AppHookName][number],
    suffix = "",
  ): void {
    const description = `App hook "${name}" in module "${this.moduleName}"${suffix}`;
    if (name === "onRoute" || name === "onRegister") {
      ensureSyncCallback(description, handler);
      return;
    }

    ensureAsyncCallback(description, handler);
  }

  getHooks(): Readonly<AppHookMap> {
    return this.hooks;
  }
}
