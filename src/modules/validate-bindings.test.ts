import { describe, type TestContext, test } from "node:test";
import Fastify from "fastify";
import {
  contract,
  createApp,
  createController,
  createHooks,
  createInstaller,
  createModule,
  createProvider,
  type ModuleAny,
  type ProviderAny,
} from "..";

async function assertInvalidApp(
  t: TestContext,
  root: ModuleAny,
  message: string | RegExp,
  overrides: ProviderAny[] = [],
): Promise<void> {
  const fastifyInstance = Fastify();
  t.after(() => fastifyInstance.close());

  await t.assert.rejects(
    () => createApp({ root, fastifyInstance, overrides }),
    { code: "STRATIFY_ERR_INVALID_MODULE_BINDINGS", message },
  );

  t.assert.strictEqual(fastifyInstance.hasDecorator("ioc"), false);
}

describe("module binding validation", () => {
  test("rejects all unmatched bindings before registering any module", async (t: TestContext) => {
    const calls: string[] = [];
    const repository = createProvider({
      name: "tasks-repository",
      expose: () => {
        calls.push("expose");
        return "repository";
      },
    });
    const unused = createProvider({
      name: "unused",
      expose: () => {
        calls.push("unused");
        return "unused";
      },
    });
    const tasks = createModule({
      name: "tasks",
      bindings: [repository, unused],
      installers: [
        createInstaller({
          deps: { repository },
          install: () => {
            calls.push("install");
          },
        }),
      ],
    });
    const root = createModule({
      name: "root",
      installers: [
        createInstaller({
          install: () => {
            calls.push("root");
          },
        }),
      ],
      subModules: [tasks],
    });

    await assertInvalidApp(
      t,
      root,
      [
        'Invalid bindings in module "tasks":',
        '  - "tasks-repository": no matching contract dependency found.',
        '  - "unused": no matching contract dependency found.',
        "Bindings must implement contracts reachable from the module's controllers, hooks, installers or provider dependencies.",
        "To fix: inject a matching contract or remove the unused binding and inject the concrete provider directly.",
      ].join("\n"),
    );

    t.assert.deepStrictEqual(calls, []);
    t.assert.deepStrictEqual(tasks.bindings, [repository, unused]);
  });

  test("contracts in unreachable bindings do not match one another", async (t: TestContext) => {
    const first = contract<string>("first");
    const second = contract<string>("second");
    const firstBinding = createProvider({
      name: first.name,
      deps: { second },
      expose: ({ second }) => second,
    });
    const secondBinding = createProvider({
      name: second.name,
      deps: { first },
      expose: ({ first }) => first,
    });

    const root = createModule({
      name: "root",
      bindings: [firstBinding, secondBinding],
    });

    await assertInvalidApp(
      t,
      root,
      /Invalid bindings in module "root":\n {2}- "first": no matching contract dependency found\.\n {2}- "second": no matching contract dependency found\./,
    );
  });

  test("accepts contracts reached through a binding's nested dependencies", async (t: TestContext) => {
    const repository = contract<string>("repository");
    const service = contract<string>("service");
    const repositoryBinding = createProvider({
      name: repository.name,
      expose: () => "repository",
    });
    const helper = createProvider({
      name: "helper",
      deps: { repository },
      expose: ({ repository }) => repository,
    });
    const serviceBinding = createProvider({
      name: service.name,
      deps: { helper },
      expose: ({ helper }) => `service:${helper}`,
    });
    const root = createModule({
      name: "root",
      bindings: [repositoryBinding, serviceBinding],
      controllers: [
        createController({
          deps: { service },
          build: ({ builder, deps }) => {
            builder.addRoute({
              method: "GET",
              url: "/",
              handler: async () => deps.service,
            });
          },
        }),
      ],
    });

    const app = await createApp({ root });
    t.after(() => app.close());

    const response = await app.inject({ method: "GET", url: "/" });
    t.assert.strictEqual(response.statusCode, 200);
    t.assert.strictEqual(response.body, "service:repository");
  });

  test("accepts contracts required by application hooks", async (t: TestContext) => {
    const port = contract<string>("marker");
    const binding = createProvider({ name: port.name, expose: () => "ready" });
    const events: string[] = [];
    const root = createModule({
      name: "root",
      bindings: [binding],
      hooks: [
        createHooks({
          type: "app",
          deps: { port },
          build: ({ builder, deps }) => {
            builder.addHook("onReady", async () => {
              events.push(deps.port);
            });
          },
        }),
      ],
    });

    const app = await createApp({ root });
    t.after(() => app.close());
    t.assert.deepStrictEqual(events, ["ready"]);
  });

  test("does not count contracts used only in a child or sibling module", async (t: TestContext) => {
    const port = contract<string>("repository");
    const binding = createProvider({ name: port.name, expose: () => "repo" });
    const consumer = createModule({
      name: "consumer",
      encapsulate: false,
      bindings: [binding],
      installers: [createInstaller({ deps: { port }, install: () => {} })],
    });

    await t.test("parent", async (t: TestContext) => {
      await assertInvalidApp(
        t,
        createModule({
          name: "parent",
          bindings: [binding],
          subModules: [consumer],
        }),
        /Invalid bindings in module "parent":/,
      );
    });

    await t.test("sibling", async (t: TestContext) => {
      await assertInvalidApp(
        t,
        createModule({
          name: "root",
          subModules: [
            consumer,
            createModule({
              name: "sibling",
              encapsulate: false,
              bindings: [binding],
            }),
          ],
        }),
        /Invalid bindings in module "sibling":/,
      );
    });
  });

  test("validates each module independently with shared contracts and different bindings", async (t: TestContext) => {
    const port = contract<string>("repository");
    const first = createProvider({ name: port.name, expose: () => "first" });
    const second = createProvider({ name: port.name, expose: () => "second" });
    const root = createModule({
      name: "root",
      subModules: [first, second, first].map((binding, index) =>
        createModule({
          name: `child-${index}`,
          bindings: [binding],
          controllers: [
            createController({
              deps: { port },
              build: ({ builder, deps }) => {
                builder.addRoute({
                  method: "GET",
                  url: `/${index}`,
                  handler: async () => deps.port,
                });
              },
            }),
          ],
        }),
      ),
    });
    const app = await createApp({ root });
    t.after(() => app.close());

    for (const [index, expected] of ["first", "second", "first"].entries()) {
      const response = await app.inject({ method: "GET", url: `/${index}` });
      t.assert.strictEqual(response.statusCode, 200);
      t.assert.strictEqual(response.body, expected);
    }
  });

  test("preserves production bindings when an override removes their dependencies", async (t: TestContext) => {
    const repository = contract<string>("repository");
    const service = contract<string>("service");
    let exposures = 0;
    const repositoryBinding = createProvider({
      name: repository.name,
      expose: () => {
        exposures += 1;
        return "real";
      },
    });
    const serviceBinding = createProvider({
      name: service.name,
      deps: { repository },
      expose: ({ repository }) => repository,
    });
    const fake = createProvider({ name: service.name, expose: () => "fake" });
    const root = createModule({
      name: "root",
      bindings: [serviceBinding, repositoryBinding],
      installers: [createInstaller({ deps: { service }, install: () => {} })],
    });

    const app = await createApp({ root, overrides: [fake] });
    t.after(() => app.close());
    t.assert.strictEqual(await app.ioc.get(service), "fake");
    t.assert.strictEqual(await app.ioc.get(serviceBinding), "fake");
    t.assert.strictEqual(await app.ioc.get(fake), "fake");
    await t.assert.rejects(
      () => app.ioc.get(repositoryBinding),
      /not registered/,
    );
    t.assert.strictEqual(exposures, 0);

    const realApp = await createApp({ root });
    t.after(() => realApp.close());
    t.assert.strictEqual(await realApp.ioc.get(service), "real");
    t.assert.strictEqual(exposures, 1);
    t.assert.deepStrictEqual(root.bindings, [
      serviceBinding,
      repositoryBinding,
    ]);
  });

  test("accepts additional bindings reached through applicable overrides", async (t: TestContext) => {
    const service = contract<string>("service");
    const repository = contract<string>("repository");
    const serviceBinding = createProvider({
      name: service.name,
      expose: () => "real",
    });
    const repositoryBinding = createProvider({
      name: repository.name,
      expose: () => "repository",
    });
    const replacement = createProvider({
      name: service.name,
      deps: { repository },
      expose: ({ repository }) => repository,
    });
    const consumer = createProvider({
      name: "consumer",
      deps: { service },
      expose: ({ service }) => service,
    });
    const root = createModule({
      name: "root",
      bindings: [serviceBinding, repositoryBinding],
      installers: [createInstaller({ deps: { consumer }, install: () => {} })],
    });

    const app = await createApp({
      root,
      overrides: [serviceBinding, replacement],
    });
    t.after(() => app.close());
    t.assert.strictEqual(await app.ioc.get(consumer), "repository");
  });

  test("accepts a binding introduced by overriding an ordinary provider", async (t: TestContext) => {
    const repository = contract<string>("repository");
    const binding = createProvider({
      name: repository.name,
      expose: () => "repository",
    });
    const service = createProvider({ name: "service", expose: () => "real" });
    const replacement = createProvider({
      name: service.name,
      deps: { repository },
      expose: ({ repository }) => repository,
    });
    const root = createModule({
      name: "root",
      bindings: [binding],
      installers: [createInstaller({ deps: { service }, install: () => {} })],
    });

    const app = await createApp({ root, overrides: [replacement] });
    t.after(() => app.close());
    t.assert.strictEqual(await app.ioc.get(service), "repository");
  });

  test("does not count unused or superseded overrides", async (t: TestContext) => {
    const repository = contract<string>("repository");
    const binding = createProvider({
      name: repository.name,
      expose: () => "repo",
    });
    const service = createProvider({ name: "service", expose: () => "real" });
    const replacement = createProvider({
      name: service.name,
      deps: { repository },
      expose: ({ repository }) => repository,
    });
    const root = createModule({
      name: "root",
      bindings: [binding],
      installers: [createInstaller({ deps: { service }, install: () => {} })],
    });

    await t.test("unused", async (t: TestContext) => {
      const unrelated = createProvider({
        name: "unrelated",
        deps: { repository },
        expose: ({ repository }) => repository,
      });
      await assertInvalidApp(t, root, /"repository": no matching contract/, [
        unrelated,
      ]);
    });

    await t.test("superseded", async (t: TestContext) => {
      await assertInvalidApp(t, root, /"repository": no matching contract/, [
        replacement,
        service,
      ]);
    });
  });

  test("does not allow an override to substitute for a missing local binding", async (t: TestContext) => {
    const port = contract<string>("missing");
    const another = contract<string>("another");
    const binding = createProvider({
      name: another.name,
      expose: () => "another",
    });
    const override = createProvider({ name: port.name, expose: () => "fake" });
    const root = createModule({
      name: "root",
      bindings: [binding],
      installers: [
        createInstaller({ deps: { another, port }, install: () => {} }),
      ],
    });
    const fastifyInstance = Fastify();
    t.after(() => fastifyInstance.close());
    await t.assert.rejects(
      () => createApp({ root, overrides: [override], fastifyInstance }),
      {
        code: "STRATIFY_ERR_MISSING_CONTRACT_BINDING",
        message: 'Contract provider "missing" has no binding in module "root".',
      },
    );
  });

  test("rejects a shadowed binding with the same name", async (t: TestContext) => {
    const port = contract<string>("repository");
    const first = createProvider({ name: port.name, expose: () => "first" });
    const second = createProvider({ name: port.name, expose: () => "second" });
    const root = createModule({
      name: "root",
      bindings: [first, second],
      installers: [createInstaller({ deps: { port }, install: () => {} })],
    });
    await assertInvalidApp(
      t,
      root,
      /"repository": shadowed by an earlier binding/,
    );
  });

  test("rejects a contract used as a concrete binding", async (t: TestContext) => {
    const port = contract<string>("repository");
    const root = createModule({
      name: "root",
      bindings: [port],
      installers: [createInstaller({ deps: { port }, install: () => {} })],
    });
    await assertInvalidApp(
      t,
      root,
      /"repository": is a contract; bind a concrete provider/,
    );
  });

  test("reports unmatched bindings even when the reachable graph contains a cycle", async (t: TestContext) => {
    const first = contract<string>("first");
    const second = contract<string>("second");
    const firstBinding = createProvider({
      name: first.name,
      deps: { second },
      expose: ({ second }) => second,
    });
    const secondBinding = createProvider({
      name: second.name,
      deps: { first },
      expose: ({ first }) => first,
    });
    const unused = createProvider({ name: "unused", expose: () => "unused" });
    const root = createModule({
      name: "root",
      bindings: [firstBinding, secondBinding, unused],
      installers: [createInstaller({ deps: { first }, install: () => {} })],
    });
    await assertInvalidApp(t, root, /"unused": no matching contract/);
  });
});
