/** @vitest-environment node */
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'

import { describe, expect, it } from 'vitest'
import type { TestSpecification, Vitest } from 'vitest/node'

import { slowTestFiles, SlowFirstSequencer } from '../slow-first-sequencer.js'

const root = resolve(import.meta.dirname, '../..')

/** A sequencer without earlier results, so Vitest's own order is by size. */
function sequencer(configRoot: string) {
  return new SlowFirstSequencer({
    config: { root: configRoot },
    cache: { getTestSpecificationResult: () => undefined },
  } as unknown as Vitest)
}

describe('slow-first test order', () => {
  it('lists files that exist', () => {
    expect(
      slowTestFiles.filter((file) => !existsSync(resolve(root, file))),
    ).toEqual([])
  })

  it('starts the listed files, then process tests, then DOM tests, each by size', async () => {
    const workspace = await mkdtemp(join(tmpdir(), 'ghost-slow-first-'))
    try {
      const [slowest, second] = slowTestFiles as [string, string]
      const tests = [
        { file: 'dom-small.test.ts', size: 1, name: 'dom' },
        { file: second, size: 2, name: 'process' },
        { file: 'process-small.test.ts', size: 3, name: 'process' },
        { file: slowest, size: 4, name: 'dom' },
        { file: 'process-large.test.ts', size: 5, name: 'process' },
        { file: 'dom-large.test.ts', size: 9, name: 'dom' },
      ]
      const files: TestSpecification[] = []
      for (const { file, size, name } of tests) {
        const moduleId = join(workspace, file)
        await mkdir(dirname(moduleId), { recursive: true })
        await writeFile(moduleId, 'x'.repeat(size))
        const config = { isolate: true, sequence: { groupOrder: 0 } }
        files.push({
          project: { name, config },
          moduleId,
        } as unknown as TestSpecification)
      }

      const sorted = await sequencer(workspace).sort(files)

      expect(sorted.map(({ moduleId }) => moduleId)).toEqual(
        [
          slowest,
          second,
          'process-large.test.ts',
          'process-small.test.ts',
          'dom-large.test.ts',
          'dom-small.test.ts',
        ].map((file) => join(workspace, file)),
      )
    } finally {
      await rm(workspace, { recursive: true, force: true })
    }
  })
})
