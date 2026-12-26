/** @vitest-environment node */
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'
import type { TestSpecification, Vitest } from 'vitest/node'

import { slowTestFiles, SlowFirstSequencer } from '../slow-first-sequencer.js'

const root = resolve(import.meta.dirname, '../..')

/** A sequencer without earlier results, so Vitest's own order is by size. */
function sequencer(sizes: Record<string, number>) {
  return new SlowFirstSequencer({
    config: { root },
    cache: {
      getFileTestResults: () => undefined,
      getFileStats: (key: string) => ({ size: sizes[key.replace(/^:/, '')] }),
    },
  } as unknown as Vitest)
}

describe('slow-first test order', () => {
  it('lists files that exist', () => {
    expect(
      slowTestFiles.filter((file) => !existsSync(resolve(root, file))),
    ).toEqual([])
  })

  it('starts the listed files first and keeps every other file in order', async () => {
    const [slowest, second] = slowTestFiles as [string, string]
    const sizes = {
      'small.test.ts': 1,
      [second]: 2,
      [slowest]: 3,
      'large.test.ts': 9,
    }
    const project = {
      name: '',
      config: { isolate: true, sequence: { groupOrder: 0 } },
    }
    const files = Object.keys(sizes).map(
      (file) =>
        ({
          project,
          moduleId: resolve(root, file),
        }) as unknown as TestSpecification,
    )

    const sorted = await sequencer(sizes).sort(files)

    expect(sorted.map(({ moduleId }) => moduleId)).toEqual(
      [slowest, second, 'large.test.ts', 'small.test.ts'].map((file) =>
        resolve(root, file),
      ),
    )
  })
})
