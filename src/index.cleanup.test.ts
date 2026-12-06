import { describe, type TestContext, test } from "node:test";
import Fastify from "fastify";
import {
  contract,
  createApp,
  createInstaller,
  createModule,
  createProvider,
} from ".";

describe("application ownership and provider cleanup", () => {
  test("rolls back successful acquisitions and closes a Core-owned Fastify instance after registration failure", async (t: TestContext) => {
    const failure = new Error("provider creation failed");
    const events: string[] = [];
    const dependency = createProvider({
      name: "dependency",
      expose: () => {
        events.push("acquire");
        return { active: true };
      },
      onClose: ({ value }) => {
        value.active = false;
        events.push("dispose");
      },
    });
    const failed = createProvider({
      name: "failed",
      deps: { dependency },
      expose: (): unknown => {
        throw failure;
      },
      onClose: () => events.push("failed-dispose"),
    });
    const root = createModule({
      name: "root",
      installers: [
        createInstaller({
          install: ({ fastify }) => {
            fastify.addHook("onClose", async () => {
              events.push("fastify-close");
            });
          },
        }),
        createInstaller({ deps: { failed }, install: () => {} }),
      ],
    });
    await t.assert.rejects(
      () => createApp({ root }),
      (error: unknown) => error === failure,
    );
    t.assert.deepStrictEqual(events, ["acquire", "fastify-close", "dispose"]);
  });

  test("preserves caller-owned Fastify and never repeats provider rollback when caller closes", async (t: TestContext) => {
    const fastify = Fastify();
    t.after(() => fastify.close());
    const failure = new Error("installer failed");
    const events: string[] = [];
    fastify.addHook("onClose", async () => {
      events.push("caller-close");
    });
    const resource = createProvider({
      name: "resource",
      expose: () => ({ active: true }),
      onClose: ({ value }) => {
        t.assert.strictEqual(value.active, true);
        value.active = false;
        events.push("dispose");
      },
    });
    const root = createModule({
      name: "root",
      installers: [
        createInstaller({
          deps: { resource },
          install: () => {
            throw failure;
          },
        }),
      ],
    });
    await t.assert.rejects(
      () => createApp({ root, fastifyInstance: fastify }),
      (error: unknown) => error === failure,
    );
    t.assert.deepStrictEqual(events, ["dispose"]);
    await t.assert.rejects(() => fastify.ioc.get(resource), {
      code: "STRATIFY_ERR_CONTAINER_CLOSING",
    });
    await fastify.close();
    await fastify.close();
    t.assert.deepStrictEqual(events, ["dispose", "caller-close"]);
  });

  test("rolls back all acquired providers when readiness fails", async (t: TestContext) => {
    const failure = new Error("readiness failed");
    const events: string[] = [];
    const dependency = createProvider({
      name: "dependency",
      expose: () => 1,
      onReady: () => events.push("dependency-ready"),
      onClose: () => events.push("dependency-close"),
    });
    const consumer = createProvider({
      name: "consumer",
      deps: { dependency },
      expose: ({ dependency }) => dependency,
      onReady: () => {
        events.push("consumer-ready");
        throw failure;
      },
      onClose: () => events.push("consumer-close"),
    });
    const other = createProvider({
      name: "other",
      expose: () => 2,
      onReady: () => events.push("other-ready"),
      onClose: () => events.push("other-close"),
    });
    const root = createModule({
      name: "root",
      installers: [
        createInstaller({ deps: { consumer, other }, install: () => {} }),
      ],
    });
    await t.assert.rejects(
      () => createApp({ root }),
      (error: unknown) => error === failure,
    );
    t.assert.deepStrictEqual(events, [
      "dependency-ready",
      "consumer-ready",
      "other-close",
      "consumer-close",
      "dependency-close",
    ]);
  });

  test("continues normal shutdown despite provider callback errors", async (t: TestContext) => {
    const dependencyFailure = new Error("dependency cleanup failed");
    const consumerFailure = new Error("consumer cleanup failed");
    const events: string[] = [];
    const dependency = createProvider({
      name: "dependency",
      expose: () => 1,
      onClose: () => {
        events.push("dependency-close");
        throw dependencyFailure;
      },
    });
    const consumer = createProvider({
      name: "consumer",
      deps: { dependency },
      expose: ({ dependency }) => dependency,
      onClose: () => {
        events.push("consumer-close");
        throw consumerFailure;
      },
    });
    const other = createProvider({
      name: "other",
      expose: () => 2,
      onClose: () => events.push("other-close"),
    });
    const root = createModule({
      name: "root",
      installers: [
        createInstaller({ deps: { consumer, other }, install: () => {} }),
      ],
    });
    const app = await createApp({ root });
    t.after(() => app.close());
    await t.assert.rejects(
      () => app.close(),
      (error: unknown) => {
        t.assert.ok(error instanceof AggregateError);
        t.assert.deepStrictEqual(error.errors, [
          consumerFailure,
          dependencyFailure,
        ]);
        return true;
      },
    );
    t.assert.deepStrictEqual(events, [
      "other-close",
      "consumer-close",
      "dependency-close",
    ]);
    await app.close();
    t.assert.deepStrictEqual(events, [
      "other-close",
      "consumer-close",
      "dependency-close",
    ]);
  });

  test("reports the original startup failure and a rollback error together", async (t: TestContext) => {
    const startupFailure = new Error("startup failure");
    const disposalFailure = new Error("disposal failure");
    let disposals = 0;
    const provider = createProvider({
      name: "resource",
      expose: () => 1,
      onClose: () => {
        disposals++;
        throw disposalFailure;
      },
    });
    const root = createModule({
      name: "root",
      installers: [
        createInstaller({
          deps: { provider },
          install: () => {
            throw startupFailure;
          },
        }),
      ],
    });
    await t.assert.rejects(
      () => createApp({ root }),
      (error: unknown) => {
        t.assert.ok(error instanceof AggregateError);
        t.assert.strictEqual(error.cause, startupFailure);
        t.assert.deepStrictEqual(error.errors, [
          startupFailure,
          disposalFailure,
        ]);
        return true;
      },
    );
    t.assert.strictEqual(disposals, 1);
  });

  test("caller-owned rollback errors do not close Fastify or retry provider disposal", async (t: TestContext) => {
    const startupFailure = new Error("startup failure");
    const disposalFailure = new Error("disposal failure");
    const fastify = Fastify();
    t.after(() => fastify.close());
    let callerCloses = 0;
    let disposals = 0;
    fastify.addHook("onClose", async () => {
      callerCloses++;
    });
    const provider = createProvider({
      name: "resource",
      expose: () => 1,
      onClose: () => {
        disposals++;
        throw disposalFailure;
      },
    });
    const root = createModule({
      name: "root",
      installers: [
        createInstaller({
          deps: { provider },
          install: () => {
            throw startupFailure;
          },
        }),
      ],
    });
    await t.assert.rejects(
      () => createApp({ root, fastifyInstance: fastify }),
      (error: unknown) => {
        t.assert.ok(error instanceof AggregateError);
        t.assert.strictEqual(error.cause, startupFailure);
        t.assert.deepStrictEqual(error.errors, [
          startupFailure,
          disposalFailure,
        ]);
        return true;
      },
    );
    t.assert.strictEqual(callerCloses, 0);
    t.assert.strictEqual(disposals, 1);
    await t.assert.rejects(
      () => fastify.close(),
      (error: unknown) => error === disposalFailure,
    );
    t.assert.strictEqual(callerCloses, 1);
    t.assert.strictEqual(disposals, 1);
  });

  test("does not acquire inactive providers on shutdown; closes explicitly acquired late values", async (t: TestContext) => {
    const port = contract<string>("resource");
    const events: string[] = [];
    const providers = ["first", "second", "third"].map((label) =>
      createProvider({
        name: port.name,
        expose: () => {
          events.push(`${label}-acquire`);
          return label;
        },
        onReady: () => events.push(`${label}-ready`),
        onClose: () => events.push(`${label}-close`),
      }),
    );
    const consumer = createProvider({
      name: "consumer",
      deps: { port },
      expose: ({ port }) => port,
    });
    const root = createModule({
      name: "root",
      subModules: providers.map((binding, index) =>
        createModule({
          name: `child-${index}`,
          bindings: [binding],
          installers: [
            createInstaller({ deps: { consumer }, install: () => {} }),
          ],
        }),
      ),
    });
    const app = await createApp({ root });
    t.after(() => app.close());
    t.assert.deepStrictEqual(events, ["first-acquire", "first-ready"]);
    t.assert.strictEqual(await app.ioc.get(providers[1]), "second");
    await app.close();
    t.assert.deepStrictEqual(events, [
      "first-acquire",
      "first-ready",
      "second-acquire",
      "second-close",
      "first-close",
    ]);
    await t.assert.rejects(() => app.ioc.get(providers[0]), {
      code: "STRATIFY_ERR_CONTAINER_CLOSING",
    });
    await t.assert.rejects(() => app.ioc.get(providers[2]), {
      code: "STRATIFY_ERR_CONTAINER_CLOSING",
    });
  });
});
