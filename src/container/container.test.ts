import { type TestContext, test } from "node:test";
import Fastify from "fastify";
import { createProvider } from "../providers";
import { Container } from "./container";

test("shutdown drains in-flight provider acquisitions without starting unrelated providers", async (t: TestContext) => {
  const container = new Container();
  const fastify = Fastify();
  t.after(() => fastify.close());
  const ctx = { name: "root", bindings: [] };
  const events: string[] = [];
  let complete = () => {};
  const gate = new Promise<void>((resolve) => {
    complete = resolve;
  });
  const slow = createProvider({
    name: "slow",
    expose: async () => {
      await gate;
      events.push("slow-acquire");
      return 1;
    },
    onClose: () => events.push("slow-close"),
  });
  const following = createProvider({
    name: "following",
    expose: () => {
      events.push("following-acquire");
      return 2;
    },
    onClose: () => events.push("following-close"),
  });
  const parent = createProvider({
    name: "parent",
    deps: { slow, following },
    expose: ({ slow, following }) => {
      events.push("parent-acquire");
      return slow + following;
    },
    onClose: () => events.push("parent-close"),
  });
  const unrelated = createProvider({
    name: "unrelated",
    expose: () => events.push("unrelated-acquire"),
  });
  const acquisition = container.get(parent, ctx);
  const closing = container.close(fastify);
  t.assert.strictEqual(container.close(fastify), closing);
  try {
    await t.assert.rejects(() => container.get(unrelated, ctx), {
      code: "STRATIFY_ERR_CONTAINER_CLOSING",
    });
    t.assert.deepStrictEqual(events, []);
  } finally {
    complete();
  }
  t.assert.strictEqual(await acquisition, 3);
  await closing;
  t.assert.deepStrictEqual(events, [
    "slow-acquire",
    "following-acquire",
    "parent-acquire",
    "parent-close",
    "following-close",
    "slow-close",
  ]);
  await container.close(fastify);
  await t.assert.rejects(() => container.get(parent, ctx), {
    code: "STRATIFY_ERR_CONTAINER_CLOSING",
  });
});
