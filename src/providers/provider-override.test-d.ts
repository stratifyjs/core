import { expectError, expectType } from "tsd";
import { createProvider, type ProviderContract, type ProviderDef } from "..";

interface Db {
  url: string;
}

type DbContract = ProviderContract<Db>;

const db: DbContract = createProvider({
  name: "db",
  expose: () => ({ url: "real" }),
});

const repo = createProvider({
  name: "repo",
  deps: { db },
  expose: ({ db }) => db.url,
});

const repoDouble = repo.withProviders((deps) => ({
  ...deps,
  db, // reuse db, or swap with another DbContract
}));

expectType<
  ProviderDef<
    {
      readonly db: DbContract;
    },
    string
  >
>(repo);

expectType<
  ProviderDef<
    {
      readonly db: DbContract;
    },
    string
  >
>(repoDouble);

expectError(repo.withProviders((deps) => ({ ...deps, db: 1 })));

const service = createProvider({
  name: "service",
  deps: { repo, db },
  expose: ({ repo, db }) => ({ repo, url: db.url }),
});
const modified = service.withProviders((deps) => ({ ...deps, db }));
expectType<typeof service>(modified);
expectType<typeof repo>(modified.deps.repo);
expectType<Promise<{ repo: string; url: string }>>(modified.resolve());
