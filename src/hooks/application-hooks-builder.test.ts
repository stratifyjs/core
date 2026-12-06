import assert from "node:assert";
import { describe, test } from "node:test";
import {
  STRATIFY_ERR_EXPECTED_ASYNC_CALLBACK,
  STRATIFY_ERR_EXPECTED_SYNC_CALLBACK,
} from "../errors";
import { AppHooksBuilder } from "./application-hooks-builder";

const ASYNC_HOOKS = ["onReady", "onClose", "onListen", "preClose"] as const;
const SYNC_HOOKS = ["onRoute", "onRegister"] as const;
const HOOKS = [...ASYNC_HOOKS, ...SYNC_HOOKS];

describe("AppHooksBuilder", () => {
  const asyncFn = async () => {};
  const asyncFn2 = async () => {};
  const syncFn = () => {};

  test("should add and retrieve hooks", () => {
    const builder = new AppHooksBuilder("users");
    builder.addHook("onReady", asyncFn);
    builder.addHook("onClose", asyncFn);

    const hooks = builder.getHooks();

    assert.deepStrictEqual(hooks.onReady, [asyncFn]);
    assert.deepStrictEqual(hooks.onClose, [asyncFn]);
  });

  test("should add multiple hooks with addHooks()", () => {
    const builder = new AppHooksBuilder("core");
    const handlers = [asyncFn, asyncFn2];

    const result = builder.addHooks("onReady", handlers);
    assert.strictEqual(result, builder, "addHooks should be chainable");

    const hooks = builder.getHooks();
    assert.deepStrictEqual(
      hooks.onReady,
      handlers,
      "addHooks should push all handlers into the array",
    );
  });

  test("should be chainable", () => {
    const builder = new AppHooksBuilder("users");
    assert.strictEqual(builder.addHook("onListen", asyncFn), builder);
    assert.strictEqual(
      builder.addHooks("onListen", [asyncFn, asyncFn2]),
      builder,
    );
  });

  test("accepts async lifecycle handlers", () => {
    const builder = new AppHooksBuilder("mod");

    for (const hook of ASYNC_HOOKS) {
      assert.doesNotThrow(() => builder.addHook(hook, asyncFn));
      assert.doesNotThrow(() => builder.addHooks(hook, [asyncFn, asyncFn2]));
    }
  });

  test("throws if a hook handler is not async", () => {
    const builder = new AppHooksBuilder("mod");

    for (const hook of ASYNC_HOOKS) {
      assert.throws(
        () => builder.addHook(hook, syncFn as never),
        new STRATIFY_ERR_EXPECTED_ASYNC_CALLBACK(
          `App hook "${hook}" in module "mod"`,
        ),
      );
      assert.throws(
        () => builder.addHooks(hook, [asyncFn, syncFn as never]),
        new STRATIFY_ERR_EXPECTED_ASYNC_CALLBACK(
          `App hook "${hook}" in module "mod"[1]`,
        ),
      );
      assert.deepStrictEqual(builder.getHooks()[hook], []);
    }
  });

  test("rejects non-native async lifecycle callbacks returning promises", () => {
    const builder = new AppHooksBuilder("mod");

    for (const hook of ASYNC_HOOKS) {
      assert.throws(
        () => builder.addHook(hook, () => Promise.resolve()),
        new STRATIFY_ERR_EXPECTED_ASYNC_CALLBACK(
          `App hook "${hook}" in module "mod"`,
        ),
      );
    }
  });

  test("registers original synchronous handlers without invoking or wrapping them", () => {
    const builder = new AppHooksBuilder("mod");
    let invocations = 0;
    const handler = () => {
      invocations++;
    };

    for (const hook of SYNC_HOOKS) {
      assert.strictEqual(builder.addHook(hook, handler), builder);
      assert.strictEqual(builder.addHooks(hook, [handler, syncFn]), builder);
      assert.deepStrictEqual(builder.getHooks()[hook], [
        handler,
        handler,
        syncFn,
      ]);
    }
    assert.strictEqual(invocations, 0);
  });

  test("rejects asynchronous registration handlers before registration", () => {
    const builder = new AppHooksBuilder("mod");

    for (const hook of SYNC_HOOKS) {
      assert.throws(
        () => builder.addHook(hook, asyncFn as never),
        new STRATIFY_ERR_EXPECTED_SYNC_CALLBACK(
          `App hook "${hook}" in module "mod"`,
        ),
      );
      assert.throws(
        () => builder.addHooks(hook, [syncFn, asyncFn as never]),
        new STRATIFY_ERR_EXPECTED_SYNC_CALLBACK(
          `App hook "${hook}" in module "mod"[1]`,
        ),
      );
      assert.deepStrictEqual(builder.getHooks()[hook], []);
    }
  });

  test("getHooks returns all hooks initialized", () => {
    const builder = new AppHooksBuilder("sample");
    const hooks = builder.getHooks();

    for (const hook of HOOKS) {
      assert.ok(Array.isArray(hooks[hook]), `${hook} should be an array`);
    }
  });
});
