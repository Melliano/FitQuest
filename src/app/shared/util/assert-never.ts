/** Compile-time guard for exhaustive switches over unions (docs/architecture.md §7.2). */
export function assertNever(value: never): never {
  throw new Error(`Unhandled case: ${JSON.stringify(value)}`);
}
