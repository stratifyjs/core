import { STRATIFY_ERR_EXPECTED_ASYNC_CALLBACK } from "../errors";

// biome-ignore lint/suspicious/noExplicitAny: Intentional generic type erasure.
type AnyFn = (...args: any[]) => unknown;

const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor;

export function ensureAsyncCallback(name: string, fn: AnyFn): void {
  if (fn instanceof AsyncFunction) return;

  throw new STRATIFY_ERR_EXPECTED_ASYNC_CALLBACK(name);
}

export function ensureAsyncCallbacks(
  name: string,
  fns?: AnyFn | AnyFn[],
): void {
  if (!fns) return;

  const list = Array.isArray(fns) ? fns : [fns];
  for (let i = 0; i < list.length; i++) {
    ensureAsyncCallback(`${name}[${i}]`, list[i]);
  }
}
