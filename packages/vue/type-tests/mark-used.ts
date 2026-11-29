/**
 * Marks type-test fixtures as used so `no-unused-vars` accepts bindings that
 * exist only to be type-checked. Type tests are compiled, never run, so the
 * return value carries no meaning; returning the arguments keeps them used
 * without a lint suppression.
 */
export function markUsed(...values: readonly unknown[]): readonly unknown[] {
  return values
}
