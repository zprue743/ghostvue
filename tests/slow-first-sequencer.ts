import { relative } from 'node:path'

import { BaseSequencer, type TestSpecification } from 'vitest/node'

/**
 * Slow test files that are small on disk, slowest first.
 *
 * Without a cache of earlier runs, as in CI, Vitest starts the largest files
 * first. A small file that takes long then starts near the end, and the whole
 * run waits for it. Large slow files start early either way, so leave them out.
 *
 * Seconds are from a `verify-unit` run on 2026-12-26.
 */
export const slowTestFiles: readonly string[] = [
  'tests/integration/themes-components-packed.test.ts', // 94, builds packages
  'tests/integration/examples-server-render.test.ts', // 23
  'tests/integration/component-manifest-contracts.test.ts', // 19
  'tests/integration/examples-hydration.test.ts', // 14
]

/** Starts {@link slowTestFiles} first. Every other file keeps Vitest's order. */
export class SlowFirstSequencer extends BaseSequencer {
  override async sort(
    files: TestSpecification[],
  ): Promise<TestSpecification[]> {
    const rank = ({ moduleId }: TestSpecification) => {
      const index = slowTestFiles.indexOf(
        relative(this.ctx.config.root, moduleId).replaceAll('\\', '/'),
      )
      return index === -1 ? slowTestFiles.length : index
    }
    // The sort is stable, so files outside the list stay in Vitest's order.
    const sorted = await super.sort(files)
    return sorted.sort((a, b) => rank(a) - rank(b))
  }
}
