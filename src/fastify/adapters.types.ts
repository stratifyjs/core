import type { AdapterFastifyInstance } from "./adapter-fastify-instance";

export type { AdapterFastifyInstance } from "./adapter-fastify-instance";

// biome-ignore lint/suspicious/noExplicitAny: Intentional generic type erasure.
export type AdapterAny = AdapterDef<any>;
export type AdapterMap = Record<string, AdapterAny>;
export type AdapterValues<M extends AdapterMap> = {
  [K in keyof M]: Awaited<ReturnType<M[K]["expose"]>>;
};

export interface AdapterOptions<Value = unknown> {
  name?: string;
  expose: (ctx: { fastify: AdapterFastifyInstance }) => Value | Promise<Value>;
}

export interface AdapterDef<Value = unknown> {
  name: string;
  expose: (ctx: { fastify: AdapterFastifyInstance }) => Value | Promise<Value>;
  _adapter?: never;
}

export type AdapterCache = WeakMap<AdapterAny, unknown>;
