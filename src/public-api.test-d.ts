import { expectError, expectType } from "tsd";
import * as api from "../dist/index.js";
import {
  adapter,
  controller,
  type createAdapter,
  type createController,
  type createHooks,
  type createInstaller,
  type createModule,
  type createProvider,
  hooks,
  installer,
  mod,
  provider,
} from "../dist/index.js";

expectType<typeof createProvider>(provider);
expectType<typeof createModule>(mod);
expectType<typeof createHooks>(hooks);
expectType<typeof createController>(controller);
expectType<typeof createInstaller>(installer);
expectType<typeof createAdapter>(adapter);

expectError(api.getProviderId);
expectError(api.resolveDeps);
expectError(api.getModuleId);
expectError(api.registerModule);
expectError(api.validateModuleBindings);
expectError(api.resolveProviderMap);
expectError(api.resolveAdapterMap);
expectError(api.HttpHooksBuilder);
expectError(api.AppHooksBuilder);
expectError(api.RoutesBuilder);
