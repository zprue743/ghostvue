/** @vitest-environment jsdom */

import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

const cssPath = resolve(process.cwd(), 'packages/themes/src/ghost-listbox.css')

// Every scoped selector for a part must reach it through its owning listbox
// (and, for labels and grouped options, the listbox's direct group).
const OWNED_PATHS: Record<string, string> = {
  group: '.ghost-listbox > .ghost-listbox-group',
  label: '.ghost-listbox > .ghost-listbox-group > .ghost-listbox-label',
  option:
    ':is(.ghost-listbox, .ghost-listbox > .ghost-listbox-group) > .ghost-listbox-option',
}

// The check of chosen options needs the list around a themed option too. The
// options of a transfer are the only ones it reaches through a theme host.
const CHECKED_OPTION =
  ".ghost-listbox[aria-multiselectable='true'] .ghost-listbox-option:is( [data-themed], :is(.ghost-theme, .ghost-themed-scope) .ghost-transfer * )"

function partSelectors(css: string): string[] {
  const source = css.replace(/\/\*[\s\S]*?\*\//g, '')
  const selectors: string[] = []
  for (const match of source.matchAll(/:where\(([^{]*)\)\s*\{/g)) {
    const list = (match[1] ?? '').replace(/\s+/g, ' ')
    // Split on top-level commas only; `:is(a, b)` keeps its own.
    let depth = 0
    let current = ''
    for (const char of list) {
      if (char === '(') depth += 1
      if (char === ')') depth -= 1
      if (char === ',' && depth === 0) {
        selectors.push(current.trim())
        current = ''
      } else {
        current += char
      }
    }
    selectors.push(current.trim())
  }
  return selectors.filter((selector) =>
    /\.ghost-listbox-(?:group|label|option)/.test(selector),
  )
}

describe('GhostListbox theme CSS', () => {
  it('anchors group, label, and option rules through the owning listbox', async () => {
    const selectors = partSelectors(await readFile(cssPath, 'utf8'))
    expect(selectors.length).toBeGreaterThan(0)
    const seen = new Set<string>()
    for (const selector of selectors) {
      const part = /\.ghost-listbox-(group|label|option)/.exec(selector)?.[1]
      if (!part) continue
      seen.add(part)
      // The themed wrapper marks its own element; that path needs no anchor.
      if (selector.startsWith(`.ghost-listbox-${part}[data-themed]`)) continue
      if (selector.startsWith(CHECKED_OPTION)) continue
      expect(selector).toMatch(/^:is\(\.ghost-theme, \.ghost-themed-scope\) /)
      expect(selector).toContain(OWNED_PATHS[part])
    }
    expect([...seen].sort()).toEqual(['group', 'label', 'option'])
  })

  it('styles owned parts but not same-named parts in nested content', async () => {
    const selectors = partSelectors(await readFile(cssPath, 'utf8')).filter(
      (selector) => !selector.includes('[data-themed]'),
    )
    document.body.innerHTML = `
      <div class="ghost-theme">
        <div class="ghost-listbox">
          <div class="ghost-listbox-option" id="direct">
            <div class="ghost-listbox-option" id="nested-option"></div>
            <div class="ghost-listbox-group" id="nested-group">
              <div class="ghost-listbox-label" id="nested-label"></div>
            </div>
          </div>
          <div class="ghost-listbox-group" id="group">
            <div class="ghost-listbox-label" id="label"></div>
            <div class="ghost-listbox-option" id="grouped"></div>
          </div>
        </div>
      </div>`
    const matched = (id: string) => {
      const element = document.getElementById(id)
      if (!element) throw new Error(id)
      return selectors.some((selector) => element.matches(selector))
    }
    for (const id of ['direct', 'group', 'label', 'grouped']) {
      expect(matched(id), id).toBe(true)
    }
    for (const id of ['nested-option', 'nested-group', 'nested-label']) {
      expect(matched(id), id).toBe(false)
    }
    document.body.innerHTML = ''
  })
})
