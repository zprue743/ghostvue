/** @vitest-environment node */

import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

/*
 * docs/themes/default.md tells apps which z-index the themed overlays use, so
 * that their own surfaces can stay below them. The recipes have to keep it.
 */

const root = process.cwd()
const source = join(root, 'packages/themes/src')

const page = readFileSync(join(root, 'docs/themes/default.md'), 'utf8')
const overlayLevel = Number(
  /Every themed overlay uses `z-index: (\d+)`/u.exec(page)?.[1],
)
const toastLevel = Number(
  /The toast viewport is above them all, at (\d+)/u.exec(page)?.[1],
)

/*
 * The recipes of the overlays that the page names. The color picker takes its
 * layer from the popover recipe.
 */
const overlays = [
  'combobox',
  'command-palette',
  'context-menu',
  'date-picker',
  'dialog',
  'drawer',
  'dropdown-menu',
  'hover-card',
  'mention',
  'menubar',
  'navigation-menu',
  'popover',
  'select',
  'time-picker',
  'tooltip',
  'tree-select',
].map((name) => `ghost-${name}.css`)

/*
 * A level of 10 or more competes with an app's own layers. Lower ones order
 * the parts inside one component.
 */
const pageLevels = (file: string) =>
  [
    ...readFileSync(join(source, file), 'utf8').matchAll(
      /(?<![\w-])z-index:\s*(-?\d+)/gu,
    ),
  ]
    .map(([, level]) => Number(level))
    .filter((level) => level >= 10)

/** Everything else that sits above the page, and why it may. */
const others: Record<string, number> = {
  'ghost-toast.css': toastLevel,
  // Stays below the overlays: it is part of the page, not an overlay.
  'ghost-floating-action-bar.css': 10,
}

describe('the z-index of themed overlays', () => {
  it('is in the theme page', () => {
    expect(overlayLevel).toBe(50)
    expect(toastLevel).toBe(60)
  })

  it.each(overlays)('is the documented one in %s', (file) => {
    const levels = pageLevels(file)
    expect(levels.length).toBeGreaterThan(0)
    expect(new Set(levels)).toEqual(new Set([overlayLevel]))
  })

  it('has no other level above the page in any stylesheet', () => {
    const unexpected = readdirSync(source)
      .filter((file) => file.endsWith('.css'))
      .flatMap((file) => {
        const allowed = overlays.includes(file) ? overlayLevel : others[file]
        return pageLevels(file)
          .filter((level) => level !== allowed)
          .map((level) => `${file}: ${String(level)}`)
      })
    expect(unexpected).toEqual([])
  })
})
