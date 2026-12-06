import {
  ensureAsyncCallback,
  wrapSyncCallback,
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
    const callback = this.prepareHook(name, handler);

    this.hooks[name].push(callback as never);
    return this;
  }

  // The empty tuple alternative makes TypeScript check each array literal
  // element instead of inferring a common void-returning function type.
  addHooks<T extends AppHookName>(
    name: T,
    handlers: AppHookMap[NoInfer<T>] | [],
  ): this {
    const callbacks = handlers.map((handler, i) =>
      this.prepareHook(name, handler, `[${i}]`),
    );

    for (const callback of callbacks) {
      this.hooks[name].push(callback as never);
    }
    return this;
  }

  private prepareHook(
    name: AppHookName,
    handler: AppHookMap[AppHookName][number],
    suffix = "",
  ) {
    const description = `App hook "${name}" in module "${this.moduleName}"${suffix}`;
    if (name === "onRoute" || name === "onRegister") {
      return wrapSyncCallback(description, handler);
    }

    ensureAsyncCallback(description, handler);
    return handler;
  }

  getHooks(): Readonly<AppHookMap> {
    return this.hooks;
  }
}
