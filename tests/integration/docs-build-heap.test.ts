/** @vitest-environment node */

import { describe, expect, it } from 'vitest'

import {
  DOCS_BUILD_HEAP_MB,
  docsBuildNodeOptions,
  isHeapAbort,
} from '../../scripts/lib/docs-build-heap.js'

const defaultFlag = `--max-old-space-size=${String(DOCS_BUILD_HEAP_MB)}`
// A small machine whose Node default heap is below the docs build floor.
const smallHeapMb = 2096

describe('docs build heap size', () => {
  it('adds the default heap size when NODE_OPTIONS is unset or blank', () => {
    expect(docsBuildNodeOptions(undefined, smallHeapMb)).toBe(defaultFlag)
    expect(docsBuildNodeOptions('  ', smallHeapMb)).toBe(defaultFlag)
  })

  it('keeps other options and appends the heap size', () => {
    expect(docsBuildNodeOptions('--enable-source-maps', smallHeapMb)).toBe(
      `--enable-source-maps ${defaultFlag}`,
    )
  })

  it.each([
    '--max-old-space-size=6144',
    '--enable-source-maps --max_old_space_size=8192',
    '--max-old-space-size 3072',
    '"--max-old-space-size=3072"',
  ])('keeps a heap size the caller already set (%s)', (options) => {
    expect(docsBuildNodeOptions(options, smallHeapMb)).toBe(options)
  })

  it('does not mistake another space-size flag for the heap size', () => {
    expect(docsBuildNodeOptions('--max-semi-space-size=64', smallHeapMb)).toBe(
      `--max-semi-space-size=64 ${defaultFlag}`,
    )
  })

  it('leaves a larger default heap alone so CI keeps its headroom', () => {
    expect(docsBuildNodeOptions(undefined, 8240)).toBe('')
    expect(docsBuildNodeOptions('--enable-source-maps', 8240)).toBe(
      '--enable-source-maps',
    )
  })

  it('recognizes a V8 heap abort directly or through a wrapper', () => {
    expect(isHeapAbort({ status: null, signal: 'SIGABRT' })).toBe(true)
    expect(isHeapAbort({ status: 134, signal: null })).toBe(true)
    expect(isHeapAbort({ status: 1, signal: null })).toBe(false)
  })
})
