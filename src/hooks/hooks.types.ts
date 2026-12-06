import type {
  FastifyInstance,
  FastifyPluginOptions,
  FastifyReply,
  FastifyRequest,
  RegisterOptions,
  RequestPayload,
  RouteOptions,
} from "fastify";
import type { Container } from "../container/container";
import type {
  AdapterCache,
  AdapterMap,
  AdapterValues,
} from "../fastify/adapters.types";
import type { ModuleContext } from "../modules/module.types";
import type { ExposeDeps, ProvidersMap } from "../providers";
import type { AppHooksBuilder } from "./application-hooks-builder";
import type { HttpHooksBuilder } from "./http-hooks-builder";

// --- HTTP  hooks ---
export type OnRequestHandler = (
  request: FastifyRequest,
  reply: FastifyReply,
) => Promise<unknown>;
export type OnPreParsingHandler = (
  request: FastifyRequest,
  reply: FastifyReply,
  payload: RequestPayload,
) => Promise<unknown>;
export type OnPreValidationHandler = (
  request: FastifyRequest,
  reply: FastifyReply,
) => Promise<unknown>;
export type OnPreHandlerHandler = (
  request: FastifyRequest,
  reply: FastifyReply,
) => Promise<unknown>;
export type OnPreSerializationHandler = (
  request: FastifyRequest,
  reply: FastifyReply,
  payload: unknown,
) => Promise<unknown>;
export type OnErrorHookHandler = (
  request: FastifyRequest,
  reply: FastifyReply,
  error: unknown,
) => Promise<unknown>;
export type OnSendHookHandler = (
  request: FastifyRequest,
  reply: FastifyReply,
  payload: unknown,
) => Promise<unknown>;
export type OnResponseHandler = (
  request: FastifyRequest,
  reply: FastifyReply,
) => Promise<unknown>;
export type OnTimeoutHandler = (
  request: FastifyRequest,
  reply: FastifyReply,
) => Promise<unknown>;
export type OnRequestAbortHandler = (
  request: FastifyRequest,
) => Promise<unknown>;

export type HttpHookMap = {
  onRequest: OnRequestHandler[];
  preParsing: OnPreParsingHandler[];
  preValidation: OnPreValidationHandler[];
  preHandler: OnPreHandlerHandler[];
  preSerialization: OnPreSerializationHandler[];
  onSend: OnSendHookHandler[];
  onResponse: OnResponseHandler[];
  onTimeout: OnTimeoutHandler[];
  onError: OnErrorHookHandler[];
  onRequestAbort: OnRequestAbortHandler[];
};

export type HttpHookName = keyof HttpHookMap;

export type HttpHookHandlers<K extends keyof HttpHookMap> = HttpHookMap[K];
export type HttpHookHandler<K extends keyof HttpHookMap> =
  HttpHookHandlers<K>[number];

type HttpHooksBuilderCallback<
  Providers extends ProvidersMap,
  Adaps extends AdapterMap,
> = (ctx: {
  builder: HttpHooksBuilder;
  deps: ExposeDeps<Providers>;
  adaps: AdapterValues<Adaps>;
}) => unknown | Promise<unknown>;

export interface HttpHooksOptions<
  Providers extends ProvidersMap,
  Adaps extends AdapterMap,
> {
  readonly type: "http";
  readonly deps?: Providers;
  readonly adaps?: Adaps;
  readonly name?: string;
  readonly build: HttpHooksBuilderCallback<Providers, Adaps>;
}

export interface HttpHooksConfig<
  Providers extends ProvidersMap,
  Adaps extends AdapterMap,
> {
  readonly type: "http";
  readonly deps: Providers;
  readonly adaps: Adaps;
  readonly name: string;
  readonly build: HttpHooksBuilderCallback<Providers, Adaps>;
  register(
    fastify: FastifyInstance,
    container: Container,
    ctx: ModuleContext,
  ): Promise<void>;
}

// --- Application hooks ---

export type OnReadyHandler = () => Promise<void>;

export type OnListenHandler = () => Promise<void>;

export type OnCloseHandler = () => Promise<void>;

export type OnPreCloseHandler = () => Promise<void>;

// biome-ignore lint/suspicious/noConfusingVoidType: Unlike plain void, this union admits ordinary void callbacks but rejects Promise and other value returns.
type SyncHookReturn = void | undefined;

export type OnRouteHandler = (
  this: FastifyInstance,
  route: RouteOptions,
) => SyncHookReturn;

export type OnRegisterHandler = (
  this: FastifyInstance,
  instance: FastifyInstance,
  opts: RegisterOptions & FastifyPluginOptions,
) => SyncHookReturn;

export type AppHookMap = {
  onReady: OnReadyHandler[];
  onClose: OnCloseHandler[];
  onListen: OnListenHandler[];
  onRoute: OnRouteHandler[];
  onRegister: OnRegisterHandler[];
  preClose: OnPreCloseHandler[];
};

export type AppHookName = keyof AppHookMap;

type ApplicationHooksBuilderCallback<
  Providers extends ProvidersMap,
  Adaps extends AdapterMap,
> = (ctx: {
  builder: AppHooksBuilder;
  deps: ExposeDeps<Providers>;
  adaps: AdapterValues<Adaps>;
}) => unknown | Promise<unknown>;

export interface AppHooksOptions<
  Providers extends ProvidersMap,
  Adaps extends AdapterMap,
> {
  readonly type: "app";
  readonly deps?: Providers;
  readonly adaps?: Adaps;
  readonly name?: string;
  readonly build: ApplicationHooksBuilderCallback<Providers, Adaps>;
}

export interface AppHooksConfig<
  Providers extends ProvidersMap,
  Adaps extends AdapterMap,
> {
  readonly type: "app";
  readonly deps: Providers;
  readonly adaps: Adaps;
  readonly name: string;
  readonly build: ApplicationHooksBuilderCallback<Providers, Adaps>;
  register(
    fastify: FastifyInstance,
    container: Container,
    ctx: ModuleContext,
    cache: AdapterCache,
  ): Promise<void>;
}
