import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const repository = fileURLToPath(new URL("../", import.meta.url));
const npm = process.env.npm_execpath;
assert(npm, "Run the package check through npm run test:package");

const directory = mkdtempSync(join(tmpdir(), "stratify-package-"));

function run(args, cwd = directory) {
  return execFileSync(process.execPath, args, {
    cwd,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
  });
}

try {
  const [packed] = JSON.parse(
    run(
      [
        npm,
        "pack",
        "--ignore-scripts",
        "--json",
        "--pack-destination",
        directory,
      ],
      repository,
    ),
  );
  assert.deepEqual(
    packed.files.map(({ path }) => path).sort(),
    [
      "LICENSE",
      "README.MD",
      "dist/index.cjs",
      "dist/index.d.cts",
      "dist/index.d.ts",
      "dist/index.js",
      "package.json",
    ].sort(),
  );

  writeFileSync(
    join(directory, "package.json"),
    JSON.stringify({
      name: "stratify-package-check",
      private: true,
      version: "0.0.0",
      type: "module",
    }),
  );
  const { version: nodeTypes } = JSON.parse(
    readFileSync(
      join(repository, "node_modules", "@types", "node", "package.json"),
      "utf8",
    ),
  );

  run([
    npm,
    "install",
    "--ignore-scripts",
    "--no-audit",
    "--no-fund",
    "--save-exact",
    join(directory, packed.filename),
    `@types/node@${nodeTypes}`,
  ]);

  const smoke = `
async function smoke() {
  const app = await createApp({ root: mod({ name: "package-smoke" }) });
  try {
    await app.ready();
  } finally {
    await app.close();
  }
}
smoke().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
`;
  const imports = 'import { createApp, mod } from "@stratify/core";\n';
  writeFileSync(
    join(directory, "smoke.mjs"),
    `import assert from "node:assert/strict";
assert(import.meta.resolve("@stratify/core").endsWith("/dist/index.js"));
${imports}${smoke}`,
  );
  writeFileSync(
    join(directory, "smoke.cjs"),
    `const assert = require("node:assert/strict");
const path = require("node:path");
assert.equal(path.basename(require.resolve("@stratify/core")), "index.cjs");
const { createApp, mod } = require("@stratify/core");
${smoke}`,
  );
  writeFileSync(join(directory, "smoke.mts"), imports + smoke);
  writeFileSync(join(directory, "smoke.cts"), imports + smoke);

  run(["smoke.mjs"]);
  run(["smoke.cjs"]);

  const tsc = join(repository, "node_modules", "typescript", "bin", "tsc");
  for (const mode of ["Node16", "NodeNext"]) {
    run([
      tsc,
      "--strict",
      "--noEmit",
      "--module",
      mode,
      "--moduleResolution",
      mode,
      "smoke.mts",
      "smoke.cts",
    ]);
  }

  console.log(
    "Packed artifact passed ESM, CommonJS, Node16 and NodeNext consumer checks.",
  );
} finally {
  rmSync(directory, { recursive: true, force: true });
}
