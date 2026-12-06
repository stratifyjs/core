import { defineConfig } from "tsdown";

export default defineConfig({
  entry: ["src/index.ts"],
  format: ["esm", "cjs"],
  target: "es2022",
  // TypeScript 7.0 uses the CLI-based declaration generator.
  // Revisit this when TypeScript 7.1 provides the native compiler API.
  dts: { typecheck: true },
  clean: true,
  fixedExtension: false,
  deps: { onlyBundle: [] },
  tsconfig: "tsconfig.build.json",
});
