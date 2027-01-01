import { glob, readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

/*
 * In forced colors a browser may paint a plate in the page color behind text.
 * `HighlightText` is often that same color, so text on a `Highlight` fill
 * cannot be read unless the rule also turns the adjustment off.
 */

const root = resolve(import.meta.dirname, '../..')

function forcedColorRules(css: string): { selector: string; body: string }[] {
  const source = css.replace(/\/\*[\s\S]*?\*\//g, '')
  const rules: { selector: string; body: string }[] = []
  for (const { index, 0: start } of source.matchAll(
    /@media[^{]*\(forced-colors:\s*active\)[^{]*\{/g,
  )) {
    let depth = 1
    let end = index + start.length
    for (; depth > 0 && end < source.length; end += 1) {
      if (source[end] === '{') depth += 1
      if (source[end] === '}') depth -= 1
    }
    for (const [, selector = '', body = ''] of source
      .slice(index + start.length, end)
      .matchAll(/([^{}]+)\{([^{}]*)\}/g))
      rules.push({ selector: selector.replace(/\s+/g, ' ').trim(), body })
  }
  return rules
}

describe('highlighted text in forced colors', () => {
  it('turns the color adjustment off wherever it is set', async () => {
    const sources: { file: string; css: string }[] = []
    for await (const file of glob(
      ['examples/**/*.vue', 'packages/themes/src/**/*.css'],
      { cwd: root },
    ))
      sources.push({ file, css: await readFile(resolve(root, file), 'utf8') })
    const highlighted = sources.flatMap(({ file, css }) =>
      forcedColorRules(css)
        .filter(({ body }) => /(?<![-\w])color:\s*HighlightText/i.test(body))
        .map((rule) => ({ file, ...rule })),
    )
    // The theme alone has more than this. Fewer means the search is broken.
    expect(highlighted.length).toBeGreaterThan(20)
    expect(
      highlighted
        .filter(({ body }) => !/forced-color-adjust:\s*none/.test(body))
        .map(({ file, selector }) => `${file}: ${selector}`),
    ).toEqual([])
  })
})
