import { spawn } from "node:child_process";
import { glob } from "glob";

const files = await glob("src/**/*.test.ts");
/* c8 ignore start */
if (files.length === 0) {
  process.exit(1);
}
/* c8 ignore stop */

const proc = spawn("node", ["--import", "tsx/esm", "--test", ...files], {
  stdio: "inherit",
});

proc.on("exit", (code) => {
  process.exit(code);
});
