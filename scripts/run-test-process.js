import { spawnSync } from "node:child_process";

export function runTestProcess(command, args) {
  const { status, signal, error } = spawnSync(command, args, {
    stdio: "inherit",
  });

  if (error) {
    console.error(error);
  }
  if (signal) {
    console.error(`Test process terminated by ${signal}`);
  }

  return error || signal ? 1 : (status ?? 1);
}
