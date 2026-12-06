import {
  STRATIFY_ERR_EXPECTED_ASYNC_CALLBACK,
  STRATIFY_ERR_EXPECTED_SYNC_CALLBACK,
} from "../errors";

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

// Synchronous registration hooks must not return a thenable. Native async
// functions can be rejected immediately; other functions must be checked
// when Fastify invokes them, since their return values are not known earlier.
export function wrapSyncCallback<Fn extends AnyFn>(
  name: string,
  fn: Fn,
): (this: ThisParameterType<Fn>, ...args: Parameters<Fn>) => void {
  if (typeof fn !== "function" || fn instanceof AsyncFunction) {
    throw new STRATIFY_ERR_EXPECTED_SYNC_CALLBACK(name);
  }

  return function (this: ThisParameterType<Fn>, ...args: Parameters<Fn>) {
    const result = fn.apply(this, args);
    if (
      ((typeof result === "object" && result !== null) ||
        typeof result === "function") &&
      "then" in result &&
      typeof result.then === "function"
    ) {
      // We cannot await a registration hook. Observe the rejected promise
      // (if any), then fail registration synchronously.
      void Promise.resolve(result).catch(() => {});
      throw new STRATIFY_ERR_EXPECTED_SYNC_CALLBACK(name);
    }
  };
}
