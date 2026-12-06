import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { runTestProcess } from "./run-test-process.js";

test("preserves successful and unsuccessful child exit codes", (t) => {
  t.assert.strictEqual(
    runTestProcess(process.execPath, ["-e", "process.exit(0)"]),
    0,
  );
  t.assert.strictEqual(
    runTestProcess(process.execPath, ["-e", "process.exit(7)"]),
    7,
  );
});

test("fails when the child process cannot start", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "stratify-runner-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  t.assert.strictEqual(runTestProcess(join(directory, "missing"), []), 1);
});

test("fails when the child terminates by signal", {
  skip: process.platform === "win32",
}, (t) => {
  t.assert.strictEqual(
    runTestProcess(process.execPath, [
      "-e",
      'process.kill(process.pid, "SIGTERM")',
    ]),
    1,
  );
});
