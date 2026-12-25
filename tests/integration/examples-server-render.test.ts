/** @vitest-environment node */

import type { Component } from 'vue'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { afterEach, describe, expect, it, vi } from 'vitest'

const examples = Object.entries(
  import.meta.glob<{ default: Component }>('../../examples/*/*.vue'),
).map(
  ([path, load]) =>
    [path.replace('../../examples/', '').replace('.vue', ''), load] as const,
)

afterEach(() => {
  vi.restoreAllMocks()
})

/*
 * People copy the examples into server-rendered apps. Without a DOM, this
 * catches browser globals read in setup, and every development warning.
 */
describe('examples render on the server without warnings', () => {
  it('finds the examples', () => {
    expect(examples.length).toBeGreaterThan(300)
  })

  // The first example also loads the whole library, which is slow on CI.
  it.each(examples)(
    '%s',
    async (_id, load) => {
      const output: string[] = []
      for (const method of ['warn', 'error'] as const) {
        vi.spyOn(console, method).mockImplementation((...args) => {
          output.push(args.map(String).join(' '))
        })
      }

      const example = (await load()).default
      const html = await renderToString(createSSRApp(example))

      expect(output.join('\n')).toBe('')
      expect(html).not.toBe('')
    },
    30_000,
  )
})
