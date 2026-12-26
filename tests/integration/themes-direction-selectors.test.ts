/** @vitest-environment node */

import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

/** Shipped styles, and the examples that readers copy into their own build. */
const SOURCES = ['packages/themes/src', 'packages/vue/src', 'examples']

/**
 * Lines that use `:dir()`. Vite's default CSS minifier lowers it to a list of
 * right-to-left languages, which ignores the `dir` attribute, so it works in
 * development and points the wrong way in a built app. Read the nearest `dir`
 * through a private property instead, as ghost-data-table.css does.
 */
function dirSelectors(css: string): number[] {
  // Blank out comments but keep their newlines, so line numbers stay right.
  const source = css.replace(/\/\*[\s\S]*?\*\//g, (comment) =>
    comment.replace(/[^\n]/g, ' '),
  )
  return [...source.matchAll(/:dir\(/gi)].map(
    (match) => source.slice(0, match.index).split('\n').length,
  )
}

/** A stylesheet, or the style blocks of a component. Other lines are blank. */
function stylesOf(file: string): string {
  const text = readFileSync(file, 'utf8')
  if (file.endsWith('.css')) return text
  let end = 0
  let styles = ''
  for (const match of text.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)) {
    styles += text.slice(end, match.index).replace(/[^\n]/g, '') + match[0]
    end = match.index + match[0].length
  }
  return styles
}

describe('direction in shipped styles', () => {
  it('finds :dir() and names its line, but not in a comment', () => {
    expect(
      dirSelectors('/* :dir(rtl)\n */\n.a:dir(rtl) {}\n.b[dir="rtl"] {}'),
    ).toEqual([3])
  })

  it('reads the dir attribute, never :dir()', () => {
    const files = SOURCES.flatMap((folder) =>
      readdirSync(resolve(process.cwd(), folder), {
        recursive: true,
        encoding: 'utf8',
      })
        .filter((file) => /\.(?:css|vue)$/.test(file))
        .map((file) => `${folder}/${file}`),
    )
    expect(files).toContain('packages/themes/src/ghost-carousel.css')
    expect(files).toContain('examples/slider/input-level-meter.vue')
    expect(
      files.flatMap((file) =>
        dirSelectors(stylesOf(resolve(process.cwd(), file))).map(
          (line) => `${file}:${String(line)}`,
        ),
      ),
    ).toEqual([])
  })
})
