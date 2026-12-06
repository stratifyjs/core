import { glob } from "glob";
import { runTestProcess } from "./run-test-process.js";

const files = await glob("src/**/*.test.ts");
/* c8 ignore start */
if (files.length === 0) {
  process.exit(1);
}
/* c8 ignore stop */

process.exitCode = runTestProcess(process.execPath, [
  "--import",
  "tsx/esm",
  "--test",
  ...files,
  "scripts/run-test-process.test.js",
]);
