/** @vitest-environment node */

import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { ghostExamples, ghostExampleSourcePath } from '../../examples/registry'

/*
 * Issue #447: the headless command palette examples portal an unstyled
 * overlay and surface to <body>, so each one carries the same consumer
 * stylesheet. Each SFC keeps its own copy so the shown and copied source
 * stays self-contained; this keeps the copies identical and fails when a new
 * headless palette example ships without the block.
 */

const headless = ghostExamples.filter(
  (example) =>
    example.id.startsWith('command-palette/') && example.layer === 'headless',
)

function source(id: string): string {
  return readFileSync(join(process.cwd(), ghostExampleSourcePath(id)), 'utf8')
}

function sharedBlock(id: string): string {
  const blocks = [...source(id).matchAll(/<style>([\s\S]*?)<\/style>/g)]
    .map((match) => match[1] ?? '')
    .filter((block) => block.includes('.command-palette-demo {'))
  expect(blocks).toHaveLength(1)
  return blocks[0] ?? ''
}

describe('headless command palette example styles', () => {
  it('covers every headless command palette example', () => {
    expect(headless.map((example) => example.id).sort()).toEqual([
      'command-palette/basic',
      'command-palette/shortcut',
      'command-palette/virtualized',
    ])
  })

  it.each(headless.map((example) => [example.id]))(
    '%s stays headless and paints its overlay and surface with the shared block',
    (id) => {
      const text = source(id)
      expect(text).toContain("from '@ghostvue/vue'")
      expect(text).not.toContain('@ghostvue/themes')
      expect(text).toContain(
        '<GhostCommandPaletteOverlay class="command-palette-demo__overlay" />',
      )
      expect(text).toContain(
        '<GhostCommandPaletteContent class="command-palette-demo">',
      )
      expect(sharedBlock(id)).toBe(sharedBlock('command-palette/basic'))
    },
  )
})
