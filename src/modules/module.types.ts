import type { FastifyInstance } from "fastify";
import type { ControllerConfig } from "../controllers";
import type { InstallerConfig } from "../fastify/installers.types";
import type { AppHooksConfig, HttpHooksConfig } from "../hooks";
import type { ExposeDeps, ProviderAny, ProvidersMap } from "../providers";

export interface ModuleContext {
  name: string;
  bindings: ProviderAny[];
}

export type AccessFastifyCallback<Providers extends ProvidersMap> = (ctx: {
  fastify: FastifyInstance;
  deps: ExposeDeps<Providers>;
}) => unknown | Promise<unknown>;

// biome-ignore lint/suspicious/noExplicitAny: Intentional generic type erasure.
export type ModuleAny = ModuleDef<any>;
export type SubModulesMap = ReadonlyArray<ModuleAny>;

export interface ModuleDef<SubModules extends SubModulesMap> {
  name: string;
  subModules: SubModules;
  encapsulate: boolean;
  // biome-ignore lint/suspicious/noExplicitAny: Intentional generic type erasure.
  installers: InstallerConfig<any>[];
  // biome-ignore lint/suspicious/noExplicitAny: Intentional generic type erasure.
  controllers: ControllerConfig<any, any>[];
  bindings: ProviderAny[];
  // biome-ignore lint/suspicious/noExplicitAny: Intentional generic type erasure.
  hooks: (AppHooksConfig<any, any> | HttpHooksConfig<any, any>)[];
  _mod?: never;
}

export type ModuleOptions<SubModules extends SubModulesMap> = {
  name: string;
  subModules?: SubModules;
  encapsulate?: boolean;
  // biome-ignore lint/suspicious/noExplicitAny: Intentional generic type erasure.
  installers?: InstallerConfig<any>[];
  // biome-ignore lint/suspicious/noExplicitAny: Intentional generic type erasure.
  controllers?: ControllerConfig<any, any>[];
  bindings?: ProviderAny[];
  // biome-ignore lint/suspicious/noExplicitAny: Intentional generic type erasure.
  hooks?: (AppHooksConfig<any, any> | HttpHooksConfig<any, any>)[];
};
