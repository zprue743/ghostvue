import { test } from 'vitest'
import type { BenchFn, BenchRunOptions } from 'vitest'

/**
 * Registers one benchmark as its own test. Vitest only hands out `bench` inside
 * a test; this keeps the files a flat list of measurements.
 */
export function bench(
  name: string,
  fn: BenchFn,
  options?: BenchRunOptions,
): void {
  test(name, async ({ bench: measure }) => {
    await measure(name, fn).run(options)
  })
}
