import { describe, type TestContext, test } from "node:test";
import { createApp, createController, createHooks, createInstaller } from "..";
import { STRATIFY_ERR_LIFECYCLE_CONTRACT_DEPENDENCIES } from "../errors";
import { createModule } from "../modules";
import { contract, createProvider } from "./providers";

describe("createProvider", () => {
  test("providers can inherit other providers", async (t: TestContext) => {
    t.plan(4);

    const foo = createProvider({
      name: "foo",
      expose: async () => ({ msg: "hello" }),
    });

    const fooChild = createProvider({
      name: "fooChild",
      expose: async () => ({ msg: "hello 2" }),
    });

    const bar = createProvider({
      name: "bar",
      deps: { foo, fooChild },
      expose: async ({ foo, fooChild }) => {
        t.assert.deepStrictEqual(foo, { msg: "hello" });
        t.assert.deepStrictEqual(fooChild, { msg: "hello 2" });
        return { msg: `${foo.msg} world!` };
      },
    });

    const installer = createInstaller({
      deps: { bar },
      install: async ({ fastify, deps }) => {
        t.assert.ok(fastify.log);
        t.assert.deepStrictEqual(deps, { bar: { msg: "hello world!" } });
      },
    });

    const root = createModule({
      name: "root",
      installers: [installer],
    });

    const app = await createApp({ root });
    await app.close();
  });

  test("providers can be inherited by modules", async (t: TestContext) => {
    t.plan(2);

    const foo = createProvider({
      name: "foo",
      expose: async () => ({ x: 1 }),
    });

    const fooChild = createProvider({
      name: "fooChild",
      expose: async () => ({ x: 2 }),
    });

    const installer = createInstaller({
      deps: { foo, fooChild },
      install: async ({ fastify, deps }) => {
        t.assert.ok(fastify.log.error);
        t.assert.deepStrictEqual(deps, {
          foo: { x: 1 },
          fooChild: { x: 2 },
        });
      },
    });

    const root = createModule({
      name: "root",
      installers: [installer],
    });

    const app = await createApp({ root });
    await app.close();
  });

  test("providers can be resolved", async (t: TestContext) => {
    t.plan(1);

    const foo = createProvider({
      name: "foo",
      deps: {
        bar: createProvider({
          name: "bar",
          expose: () => ({
            x: 1,
          }),
        }),
      },
      expose: async (deps) => ({ x: 1 + deps.bar.x }),
    });

    const prov = await foo.resolve();
    t.assert.deepStrictEqual(prov, {
      x: 2,
    });
  });

  test("rejects a direct dependency with the same provider name", (t: TestContext) => {
    const dependency = createProvider({
      name: "service",
      expose: () => "dependency",
    });

    t.assert.throws(
      () =>
        createProvider({
          name: "service",
          deps: { alias: dependency },
          expose: ({ alias }) => alias,
        }),
      {
        code: "STRATIFY_ERR_PROVIDER_SELF_DEPENDENCY",
        message:
          'Provider "service" cannot depend on a provider with the same name.',
      },
    );
  });

  test("preserves errors thrown by application providers", async (t: TestContext) => {
    const failure = new Error("application failure");
    const provider = createProvider({
      name: "failing-service",
      expose: () => {
        throw failure;
      },
    });

    await t.assert.rejects(
      () => provider.resolve(),
      (error: unknown) => {
        t.assert.strictEqual(error, failure);
        return true;
      },
    );
  });

  test("rejects a direct contract dependency with the same provider name", (t: TestContext) => {
    const port = contract<string>("service");

    t.assert.throws(
      () =>
        createProvider({
          name: port.name,
          deps: { port },
          expose: ({ port }) => port,
        }),
      {
        code: "STRATIFY_ERR_PROVIDER_SELF_DEPENDENCY",
        message:
          'Provider "service" cannot depend on a provider with the same name.',
      },
    );
  });

  test("allows a dependency key matching the provider name when the dependency name differs", async (t: TestContext) => {
    const dependency = createProvider({
      name: "repository",
      expose: () => "repository",
    });
    const service = createProvider({
      name: "service",
      deps: { service: dependency },
      expose: ({ service }) => service,
    });

    t.assert.strictEqual(await service.resolve(), "repository");
  });

  test("withProviders rejects replacements with different provider names", (t: TestContext) => {
    const repository = createProvider({
      name: "repository",
      expose: () => "repository",
    });
    const service = createProvider({
      name: "service",
      deps: { repository },
      expose: ({ repository }) => repository,
    });
    for (const name of ["fake-repository", service.name]) {
      const replacement = createProvider({
        name,
        expose: () => "replacement",
      });

      t.assert.throws(
        () => service.withProviders(() => ({ repository: replacement })),
        {
          code: "STRATIFY_ERR_INVALID_DEPENDENCY_REPLACEMENT",
          message: `Provider "service" cannot replace dependency "repository": expected provider "repository", received "${name}".`,
        },
      );
    }
  });

  test("withProviders rejects renaming a cloned dependency and preserves the original", async (t: TestContext) => {
    const repository = createProvider({
      name: "repository",
      expose: () => "real",
    });
    const service = createProvider({
      name: "service",
      deps: { repo: repository },
      expose: ({ repo }) => repo,
    });

    t.assert.throws(
      () =>
        service.withProviders((deps) => {
          deps.repo.name = "fake-repository";
          return deps;
        }),
      {
        code: "STRATIFY_ERR_INVALID_DEPENDENCY_REPLACEMENT",
        message:
          'Provider "service" cannot replace dependency "repo": expected provider "repository", received "fake-repository".',
      },
    );
    t.assert.strictEqual(repository.name, "repository");
    t.assert.strictEqual(await service.resolve(), "real");
  });

  test("withProviders preserves untouched definitions and singleton identities", async (t: TestContext) => {
    let acquisitions = 0;
    const shared = createProvider({
      name: "shared",
      expose: () => ({ instance: ++acquisitions }),
    });
    const derived = createProvider({
      name: "derived",
      deps: { shared },
      expose: ({ shared }) => shared,
    });
    const repository = createProvider({
      name: "repository",
      expose: () => "real",
    });
    const fake = createProvider({
      name: repository.name,
      expose: () => "fake",
    });
    const consumer = createProvider({
      name: "consumer",
      deps: { derived, repository },
      expose: ({ derived, repository }) => ({ derived, repository }),
    });
    const replaced = consumer.withProviders((deps) => ({
      ...deps,
      repository: fake,
    }));
    t.assert.notStrictEqual(replaced, consumer);
    t.assert.notStrictEqual(replaced.deps, consumer.deps);
    t.assert.strictEqual(replaced.deps.derived, derived);
    t.assert.strictEqual(replaced.deps.repository, fake);
    t.assert.strictEqual(consumer.deps.repository, repository);

    const root = createModule({
      name: "root",
      installers: [
        createInstaller({
          deps: { derived, shared, replaced },
          install: () => {},
        }),
      ],
    });
    const app = await createApp({ root });
    t.after(() => app.close());
    const value = await app.ioc.get(replaced);
    t.assert.strictEqual(value.derived, await app.ioc.get(shared));
    t.assert.strictEqual(value.repository, "fake");
    t.assert.strictEqual(acquisitions, 1);
    t.assert.notStrictEqual((await replaced.resolve()).derived, value.derived);
    t.assert.notStrictEqual((await consumer.resolve()).derived, value.derived);
  });

  test("withProviders applies replacements rather than mutations to snapshots", async (t: TestContext) => {
    const leaf = createProvider({ name: "leaf", expose: () => "original" });
    const dependency = createProvider({
      name: "dependency",
      deps: { leaf },
      expose: ({ leaf }) => leaf,
    });
    const consumer = createProvider({
      name: "consumer",
      deps: { dependency },
      expose: ({ dependency }) => dependency,
    });
    const unchanged = consumer.withProviders((deps) => {
      deps.dependency.deps.leaf.expose = () => "changed";
      deps.dependency.expose = () => "changed";
      return deps;
    });
    t.assert.strictEqual(unchanged.deps.dependency, dependency);
    t.assert.strictEqual(dependency.deps.leaf, leaf);
    t.assert.strictEqual(await unchanged.resolve(), "original");
    t.assert.strictEqual(await consumer.resolve(), "original");
  });

  test("withProviders rejects removing a declared dependency", (t: TestContext) => {
    const repository = createProvider({
      name: "repository",
      expose: () => "real",
    });
    const deps: Record<string, typeof repository> = { repository };
    const service = createProvider({
      name: "service",
      deps,
      expose: ({ repository }) => repository,
    });

    t.assert.throws(() => service.withProviders(() => ({})), {
      code: "STRATIFY_ERR_INVALID_DEPENDENCY_REPLACEMENT",
      message:
        'Provider "service" cannot replace dependency "repository": expected provider "repository", received no provider.',
    });
  });

  test("withProviders accepts a concrete replacement preserving the contract name", async (t: TestContext) => {
    const port = contract<string>("repository");
    const service = createProvider({
      name: "service",
      deps: { repo: port },
      expose: ({ repo }) => repo,
    });
    const fake = createProvider({
      name: port.name,
      expose: () => "fake",
    });
    const replaced = service.withProviders(() => ({ repo: fake }));

    t.assert.strictEqual(await replaced.resolve(), "fake");
    t.assert.strictEqual(service.deps.repo, port);
  });

  test("providers can leverage Fastify application hooks", async (t: TestContext) => {
    t.plan(12);

    let fooReady = 0;
    let fooClosed = 0;

    const foo = createProvider({
      name: "foo",
      expose: async () => ({ x: 1 }),
      onReady: async ({ fastify, value }) => {
        fooReady++;
        t.assert.ok(fastify.log);
        t.assert.deepStrictEqual(value, { x: 1 });
      },
      onClose: async ({ fastify, value }) => {
        fooClosed++;
        t.assert.ok(fastify.log);
        t.assert.deepStrictEqual(value, { x: 1 });
      },
    });

    const fooChild = createProvider({
      name: "fooChild",
      deps: { foo },
      expose: async () => ({ x: 1 }),
      onReady: async ({ deps }) => {
        fooReady++;
        t.assert.deepStrictEqual(deps, { foo: { x: 1 } });
      },
      onClose: async ({ deps }) => {
        fooClosed++;
        t.assert.deepStrictEqual(deps, { foo: { x: 1 } });
      },
    });

    const installer = createInstaller({
      deps: { fooChild },
      install: async () => {},
    });

    const root = createModule({
      name: "root",
      installers: [installer],
    });

    t.assert.equal(fooReady, 0);
    t.assert.equal(fooClosed, 0);

    const app = await createApp({ root });
    t.assert.equal(fooReady, 2);
    t.assert.equal(fooClosed, 0);

    await app.close();
    t.assert.equal(fooReady, 2);
    t.assert.equal(fooClosed, 2);
  });

  test("singleton providers", async (t: TestContext) => {
    t.plan(1);

    let exposeCalls = 0;

    const foo = createProvider({
      name: "foo",
      expose: async () => {
        exposeCalls++;
      },
    });

    const bar = createProvider({
      name: "bar",
      deps: { foo },
      expose: async () => {},
    });

    const baz = createProvider({
      name: "baz",
      deps: { foo },
      expose: async () => {},
    });

    const installer = createInstaller({
      deps: { baz, bar },
      install: async () => {},
    });

    const root = createModule({
      name: "root",
      installers: [installer],
    });

    const app = await createApp({ root });
    t.assert.strictEqual(exposeCalls, 1);
    await app.close();
  });

  test("Alias name providers should not be allowed", async (t: TestContext) => {
    t.plan(1);

    const foo = createProvider({ name: "foo", expose: () => ({}) });
    const fooAlias = createProvider({ name: "foo", expose: () => ({}) });

    const bar = createProvider({
      name: "bar",
      deps: { foo, fooAlias },
      expose: () => ({}),
    });

    const installer = createInstaller({
      deps: { bar },
      install: async () => {},
    });

    const root = createModule({
      name: "root",
      installers: [installer],
    });

    await t.assert.rejects(() => createApp({ root }), {
      code: "STRATIFY_ERR_DUPLICATE_PROVIDER_NAME",
      message:
        /Duplicate provider name "foo" bound to different instances: p\d+ vs p\d+\./,
    });
  });

  test("provider.withProviders replaces deps with same type", async (t: TestContext) => {
    t.plan(1);

    const db = createProvider({
      name: "db",
      expose: async () => ({ url: "real" }),
    });

    const repo = createProvider({
      name: "repo",
      deps: { db },
      expose: async ({ db }) => db.url,
    });

    const fakeDb = createProvider({
      name: "db",
      expose: async () => ({ url: "fake" }),
    });

    const repoDouble = repo.withProviders((deps) => ({
      ...deps,
      db: fakeDb,
    }));

    const installer = createInstaller({
      deps: { repoDouble },
      install: async ({ deps }) => {
        t.assert.strictEqual(deps.repoDouble, "fake");
      },
    });

    const root = createModule({
      name: "root",
      installers: [installer],
    });

    const app = await createApp({ root });
    await app.close();
  });
});

describe("contract bindings", () => {
  test("throws error when contract has no binding", async (t: TestContext) => {
    const MAILER_TOKEN = "mailer";
    const Mailer = contract<{ send: (to: string, content: string) => void }>(
      MAILER_TOKEN,
    );

    const useCase = createProvider({
      name: "send-welcome",
      deps: { mailer: Mailer },
      expose: ({ mailer }) => ({
        send: (email: string) => mailer.send(email, "Welcome"),
      }),
    });

    const installer = createInstaller({
      deps: { useCase },
      install: async () => {},
    });

    const root = createModule({
      name: "root",
      installers: [installer],
      bindings: [],
    });

    await t.assert.rejects(() => createApp({ root }), {
      code: "STRATIFY_ERR_MISSING_CONTRACT_BINDING",
      message: 'Contract provider "mailer" has no binding in module "root".',
    });
  });

  test("provider cannot declare hooks and contract dependencies at the same time (detailed error)", async (t: TestContext) => {
    const MAILER_TOKEN = "mailer";
    const Mailer = contract<{ send: (to: string, msg: string) => void }>(
      MAILER_TOKEN,
    );

    const DB_TOKEN = "db";
    const Db = contract<{ whatever: () => void }>(DB_TOKEN);

    t.assert.throws(
      () =>
        createProvider({
          name: "mailer-hook-provider",
          deps: { mailer: Mailer, db: Db },
          expose: () => ({ x: 1 }),
          onReady: async () => {},
          onClose: async () => {},
        }),
      new STRATIFY_ERR_LIFECYCLE_CONTRACT_DEPENDENCIES(
        "mailer-hook-provider",
        "onReady, onClose",
        '"mailer", "db"',
      ),
    );
  });

  test("resolves correctly when contract has binding", async (t: TestContext) => {
    let sent = "";
    const MAILER_TOKEN = "mailer";
    const Mailer = contract<{ send: (to: string, content: string) => void }>(
      MAILER_TOKEN,
    );

    const smtpMailer = createProvider({
      name: MAILER_TOKEN,
      expose: () => ({
        send: (email: string, content: string) => {
          sent = `${email}:${content}`;
        },
      }),
    });

    const useCase = createProvider({
      name: "welcome",
      deps: { mailer: Mailer },
      expose: ({ mailer }) => ({
        run: (email: string) => mailer.send(email, "Hi"),
      }),
    });

    const installer = createInstaller({
      deps: { useCase },
      install: async ({ deps }) => {
        deps.useCase.run("test@example.com");
      },
    });

    const root = createModule({
      name: "root",
      installers: [installer],
      bindings: [smtpMailer],
    });

    const app = await createApp({ root });
    await app.close();

    t.assert.strictEqual(sent, "test@example.com:Hi");
  });

  test("contracts usable inside controllers", async (t: TestContext) => {
    let bound = false;
    const LOGGER_TOKEN = "logger";
    const Logger = contract<{ log: (msg: string) => void }>(LOGGER_TOKEN);

    const fakeLogger = createProvider({
      name: LOGGER_TOKEN,
      expose: () => {
        bound = true;
        return {
          log: () => {},
        };
      },
    });

    const ctrl = createController({
      name: "controller",
      deps: { logger: Logger },
      build: () => {},
    });

    const root = createModule({
      name: "root",
      controllers: [ctrl],
      bindings: [fakeLogger],
    });

    const app = await createApp({ root });
    await app.close();

    t.assert.ok(bound);
  });

  test("contract works inside hook provider", async (t: TestContext) => {
    let bound = false;
    const TRACKER_TOKEN = "tracker";
    const Tracker = contract<{ track: (msg: string) => void }>(TRACKER_TOKEN);

    const fakeTracker = createProvider({
      name: TRACKER_TOKEN,
      expose: () => {
        bound = true;
        return {
          track: () => {},
        };
      },
    });

    const hook = createHooks({
      type: "http",
      deps: { tracker: Tracker },
      build: () => {},
    });

    const root = createModule({
      name: "root",
      hooks: [hook],
      bindings: [fakeTracker],
    });

    const app = await createApp({ root });
    await app.close();

    t.assert.ok(bound);
  });

  test("contracts work as nested provider dependencies", async (t: TestContext) => {
    t.plan(1);

    let sent = "";
    const MAILER_TOKEN = "mailer";
    const Mailer = contract<{ send: (to: string, body: string) => void }>(
      MAILER_TOKEN,
    );

    const smtpMailer = createProvider({
      name: MAILER_TOKEN,
      expose: () => ({
        send: (to: string, body: string) => {
          sent = `${to}:${body}`;
        },
      }),
    });

    const notificationService = createProvider({
      name: "notification-service",
      deps: { mailer: Mailer },
      expose: ({ mailer }) => ({
        notify: (email: string) => mailer.send(email, "Notification"),
      }),
    });

    const userService = createProvider({
      name: "user-service",
      deps: { notification: notificationService },
      expose: ({ notification }) => ({
        welcome: (email: string) => notification.notify(email),
      }),
    });

    const installer = createInstaller({
      deps: { userService },
      install: async ({ deps }) =>
        deps.userService.welcome("nested@example.com"),
    });

    const root = createModule({
      name: "root",
      installers: [installer],
      bindings: [smtpMailer],
    });

    const app = await createApp({ root });
    await app.close();

    t.assert.strictEqual(sent, "nested@example.com:Notification");
  });

  test("contracts work in installer direct dependencies", async (t: TestContext) => {
    t.plan(1);

    let tracked = "";
    const TRACKER_TOKEN = "tracker";
    const Tracker = contract<{ track: (msg: string) => void }>(TRACKER_TOKEN);

    const fakeTracker = createProvider({
      name: TRACKER_TOKEN,
      expose: () => ({
        track: (msg: string) => {
          tracked = msg;
        },
      }),
    });

    const installer = createInstaller({
      deps: { tracker: Tracker },
      install: async ({ deps }) => deps.tracker.track("installer-contract-ok"),
    });

    const root = createModule({
      name: "root",
      installers: [installer],
      bindings: [fakeTracker],
    });

    const app = await createApp({ root });
    await app.close();

    t.assert.strictEqual(tracked, "installer-contract-ok");
  });
});
