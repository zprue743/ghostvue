/** @vitest-environment node */

import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import {
  ghostCodes,
  LAST_UNRESERVED_GHOST_CODE,
  reservedGhostCodeRanges,
  type ReservedGhostCodeRange,
} from '../../packages/vue/src/dev-codes'
import { renderGhostCodeDocs } from '../../packages/vue/src/dev-codes-docs'

function readRepoFile(path: string): Promise<string> {
  return readFile(
    fileURLToPath(new URL(`../../${path}`, import.meta.url)),
    'utf8',
  )
}

function codeNumber(code: string): number {
  return Number(code.slice('GHOST'.length))
}

function rangeLabel(range: ReservedGhostCodeRange): string {
  return `Reserved range ${range.first}–${range.last}: ${range.component}`
}

/**
 * Checks that `text` opens one block per reserved range, in range order, with a
 * line containing `rangeLabel(range)`, and that every code above the unreserved
 * block sits after its own range's marker and before the next one. Lines that
 * match `codeLine` name a code; other lines are ignored.
 */
function expectRangeBlocks(text: string, codeLine: RegExp): void {
  const lastUnreserved = codeNumber(LAST_UNRESERVED_GHOST_CODE)
  const ranges = [...reservedGhostCodeRanges].sort(
    (a, b) => codeNumber(a.first) - codeNumber(b.first),
  )
  const markers = ranges.map((range) => rangeLabel(range))
  const seenMarkers: string[] = []
  let current: ReservedGhostCodeRange | undefined
  for (const line of text.split('\n')) {
    const markerIndex = markers.findIndex((marker) => line.includes(marker))
    const marker = markers[markerIndex]
    if (marker !== undefined) {
      seenMarkers.push(marker)
      current = ranges[markerIndex]
      continue
    }
    const code = codeLine.exec(line)?.[1]
    if (!code || codeNumber(code) <= lastUnreserved) continue
    const owner = ranges.find(
      (range) =>
        codeNumber(code) >= codeNumber(range.first) &&
        codeNumber(code) <= codeNumber(range.last),
    )
    expect(current, `${code} must sit in its own range's block`).toBe(owner)
  }
  expect(seenMarkers, 'one marker per reserved range, in range order').toEqual(
    markers,
  )
}

describe('diagnostic code docs', () => {
  it('keeps docs/warnings.md identical to the catalog renderer', async () => {
    const markdown = await readRepoFile('docs/warnings.md')

    expect(markdown).toBe(renderGhostCodeDocs())
    expect(markdown).toContain('## GHOST001')
    expect(markdown).toContain(ghostCodes.GHOST001.title)
  })
})

// Each range's block exists on master from the moment the range is reserved,
// so branches adding codes in different ranges edit disjoint lines and merge
// master without conflicts. See docs/contributing/new-component.md.
describe('reserved range blocks', () => {
  it('keeps each range in its own block of ghostCodes', async () => {
    const source = await readRepoFile('packages/vue/src/dev-codes.ts')
    const catalog = source.slice(
      source.indexOf('export const ghostCodes = {'),
      source.indexOf('} as const satisfies Record<string, GhostCodeEntry>'),
    )

    expectRangeBlocks(catalog, /^ {2}(GHOST\d{3}): \{$/)
  })

  it('keeps each range in its own block of the GhostCode type test', async () => {
    expectRangeBlocks(
      await readRepoFile('packages/vue/src/dev-codes.test.ts'),
      /^ {6}\| '(GHOST\d{3})'$/,
    )
  })

  it('keeps each range in its own block of the generated docs', () => {
    expectRangeBlocks(renderGhostCodeDocs(), /^## (GHOST\d{3})$/)
  })
})
