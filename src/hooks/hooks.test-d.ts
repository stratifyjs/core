import type { FastifyInstance, RouteOptions } from "fastify";
import { expectError, expectType } from "tsd";
import {
  createHooks,
  type OnRegisterHandler,
  type OnRouteHandler,
} from "../../dist/index.js";

const sync = () => {};
const asyncCallback = async () => {};
const promiseCallback = () => Promise.resolve();

const onRoute: OnRouteHandler = sync;
const onRegister: OnRegisterHandler = sync;
expectError<OnRouteHandler>(asyncCallback);
expectError<OnRegisterHandler>(promiseCallback);

createHooks({
  type: "app",
  build({ builder }) {
    builder.addHook("onRoute", onRoute);
    builder.addHook("onRegister", onRegister);
    builder.addHooks("onRoute", [sync, onRoute]);
    builder.addHooks("onRegister", [
      function (instance, opts) {
        expectType<FastifyInstance>(this);
        expectType<FastifyInstance>(instance);
        expectType<string | undefined>(opts.prefix);
      },
      onRegister,
    ]);
    builder.addHook("onRoute", function (route) {
      expectType<FastifyInstance>(this);
      expectType<RouteOptions>(route);
    });
    expectError(builder.addHook("onRoute", asyncCallback));
    expectError(builder.addHook("onRegister", promiseCallback));
    expectError(builder.addHooks("onRoute", [sync, asyncCallback]));
    expectError(builder.addHooks("onRegister", [promiseCallback]));
    builder.addHook("onReady", asyncCallback);
    builder.addHooks("onClose", [asyncCallback]);
    builder.addHook("onListen", asyncCallback);
    builder.addHook("preClose", asyncCallback);
    expectError(builder.addHook("onReady", sync));
    expectError(builder.addHook("onReady", (done: () => void) => done()));
    expectError(builder.addHooks("onClose", [sync]));
    expectError(builder.addHook("onListen", sync));
    expectError(builder.addHook("preClose", sync));
  },
});

createHooks({
  type: "http",
  build({ builder }) {
    builder.addHook("onRequestAbort", asyncCallback);
    expectError(builder.addHook("onRequestAbort", sync));
    expectError(builder.addHook("onRequest", sync));
  },
});
