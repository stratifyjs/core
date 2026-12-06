import { describe, type TestContext, test } from "node:test";
import type { FastifyInstance } from "fastify";
import {
  contract,
  createApp,
  createInstaller,
  createModule,
  createProvider,
} from ".";

describe("effective provider lifecycle", () => {
  test("uses selected providers, captured dependencies and dependency-first readiness", async (t: TestContext) => {
    const events: string[] = [];
    const hookInstances: FastifyInstance[] = [];
    let unusedExposures = 0;
    const port = contract<{ label: string }>("port");
    const unselected = createProvider({
      name: "unselected",
      expose: () => {
        unusedExposures++;
        return "unused";
      },
      onReady: () => events.push("unused-ready"),
      onClose: () => events.push("unused-close"),
    });
    const bound = createProvider({
      name: port.name,
      deps: { unselected },
      expose: ({ unselected }) => ({ label: unselected }),
      onReady: () => events.push("bound-ready"),
      onClose: () => events.push("bound-close"),
    });
    const leafValue = { label: "selected" };
    const leaf = createProvider({
      name: "leaf",
      expose: () => leafValue,
      onReady: ({ fastify, value }) => {
        hookInstances.push(fastify);
        t.assert.strictEqual(value, leafValue);
        events.push("leaf-ready");
      },
      onClose: ({ value }) => {
        t.assert.strictEqual(value, leafValue);
        events.push("leaf-close");
      },
    });
    const replacement = createProvider({
      name: port.name,
      deps: { leaf },
      expose: ({ leaf }) => leaf,
      onReady: ({ fastify, deps, value }) => {
        hookInstances.push(fastify);
        t.assert.strictEqual(deps.leaf, value);
        t.assert.strictEqual(value, leafValue);
        events.push("selected-ready");
      },
      onClose: ({ deps, value }) => {
        t.assert.strictEqual(deps.leaf, value);
        t.assert.strictEqual(value, leafValue);
        events.push("selected-close");
      },
    });
    const intermediary = createProvider({
      name: "intermediary",
      deps: { port },
      expose: ({ port }) => port,
    });
    const consumer = createProvider({
      name: "consumer",
      deps: { intermediary },
      expose: ({ intermediary }) => intermediary,
      onReady: ({ fastify, deps, value }) => {
        hookInstances.push(fastify);
        t.assert.strictEqual(deps.intermediary, value);
        t.assert.strictEqual(value, leafValue);
        events.push("consumer-ready");
      },
      onClose: ({ deps, value }) => {
        t.assert.strictEqual(deps.intermediary, value);
        events.push("consumer-close");
      },
    });
    const root = createModule({
      name: "root",
      subModules: [
        createModule({
          name: "child",
          bindings: [bound],
          installers: [
            createInstaller({ deps: { consumer }, install: () => {} }),
          ],
        }),
      ],
    });
    const app = await createApp({ root, overrides: [replacement] });
    t.after(() => app.close());
    t.assert.deepStrictEqual(events, [
      "leaf-ready",
      "selected-ready",
      "consumer-ready",
    ]);
    t.assert.deepStrictEqual(hookInstances, [app, app, app]);
    for (const definition of [
      port,
      bound,
      replacement,
      leaf,
      intermediary,
      consumer,
    ]) {
      t.assert.strictEqual(await app.ioc.get(definition), leafValue);
    }
    t.assert.strictEqual(await app.ioc.get("port"), leafValue);
    await t.assert.rejects(() => app.ioc.get(unselected), /not registered/);
    await app.close();
    t.assert.deepStrictEqual(events, [
      "leaf-ready",
      "selected-ready",
      "consumer-ready",
      "consumer-close",
      "selected-close",
      "leaf-close",
    ]);
    t.assert.strictEqual(unusedExposures, 0);
  });

  test("retains module-local binding identities and rejects ambiguous application-wide lookups", async (t: TestContext) => {
    const port = contract<{ label: string }>("port");
    const events: string[] = [];
    const first = createProvider({
      name: port.name,
      expose: () => ({ label: "first" }),
      onReady: ({ value }) => events.push(`ready-${value.label}`),
      onClose: ({ value }) => events.push(`close-${value.label}`),
    });
    const second = createProvider({
      name: port.name,
      expose: () => ({ label: "second" }),
      onReady: ({ value }) => events.push(`ready-${value.label}`),
      onClose: ({ value }) => events.push(`close-${value.label}`),
    });
    const values: { label: string }[] = [];
    const root = createModule({
      name: "root",
      subModules: [first, second, first].map((binding, index) =>
        createModule({
          name: `child-${index}`,
          bindings: [binding],
          installers: [
            createInstaller({
              deps: { port },
              install: ({ deps }) => {
                values.push(deps.port);
              },
            }),
          ],
        }),
      ),
    });
    const app = await createApp({ root });
    t.after(() => app.close());
    t.assert.deepStrictEqual(
      values.map((value) => value.label),
      ["first", "second", "first"],
    );
    t.assert.strictEqual(values[0], values[2]);
    t.assert.strictEqual(await app.ioc.get(first), values[0]);
    t.assert.strictEqual(await app.ioc.get(second), values[1]);
    for (const lookup of [() => app.ioc.get(port), () => app.ioc.get("port")]) {
      await t.assert.rejects(lookup, {
        code: "STRATIFY_ERR_AMBIGUOUS_PROVIDER",
      });
    }
    await app.close();
    t.assert.deepStrictEqual(events, [
      "ready-first",
      "ready-second",
      "close-second",
      "close-first",
    ]);
  });

  test("shares a singleton across resolutions and tracks acquisitions made during ready", async (t: TestContext) => {
    const events: string[] = [];
    const port = contract<{ label: string }>("port");
    let secondExposures = 0;
    const second = createProvider({
      name: port.name,
      expose: async () => {
        secondExposures++;
        return { label: "second" };
      },
      onReady: () => events.push("second-ready"),
      onClose: () => events.push("second-close"),
    });
    const first = createProvider({
      name: port.name,
      expose: () => ({ label: "first" }),
      onReady: async ({ fastify }) => {
        events.push("first-ready");
        const [a, b] = await Promise.all([
          fastify.ioc.get(second),
          fastify.ioc.get(second),
        ]);
        t.assert.strictEqual(a, b);
      },
      onClose: () => events.push("first-close"),
    });
    const consumer = createProvider({
      name: "consumer",
      deps: { port },
      expose: ({ port }) => port,
    });
    const consumers: { label: string }[] = [];
    const root = createModule({
      name: "root",
      subModules: [first, second].map((binding, index) =>
        createModule({
          name: `child-${index}`,
          bindings: [binding],
          installers: [
            createInstaller({
              deps: { consumer },
              install: ({ deps }) => {
                consumers.push(deps.consumer);
              },
            }),
          ],
        }),
      ),
    });
    const app = await createApp({ root });
    t.after(() => app.close());
    t.assert.strictEqual(consumers[0], consumers[1]);
    t.assert.strictEqual(consumers[0], await app.ioc.get(first));
    t.assert.strictEqual(secondExposures, 1);
    t.assert.deepStrictEqual(events, ["first-ready", "second-ready"]);
    const independent = await createApp({ root });
    t.after(() => independent.close());
    t.assert.notStrictEqual(
      await independent.ioc.get(consumer),
      await app.ioc.get(consumer),
    );
    t.assert.strictEqual(secondExposures, 2);
    await app.close();
    await independent.close();
    t.assert.deepStrictEqual(events, [
      "first-ready",
      "second-ready",
      "first-ready",
      "second-ready",
      "second-close",
      "first-close",
      "second-close",
      "first-close",
    ]);
  });
});
