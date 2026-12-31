import { readFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'

import { expect, test, type Locator } from '@playwright/test'

/*
 * An app that keeps an unavailable button focusable sets `aria-disabled` and
 * nothing else. The theme has to draw it like a disabled one. A loading button
 * carries the same attribute and keeps its own look.
 */
const themesSrc = resolve(process.cwd(), 'packages/themes/src')

/** A source sheet with its relative imports inlined, as the package build does. */
async function themeFile(name: string): Promise<string> {
  const path = resolve(themesSrc, name)
  let css = await readFile(path, 'utf8')
  for (const [statement, file = ''] of css.matchAll(/@import '(\.[^']+)';/g)) {
    const imported = await themeFile(resolve(dirname(path), file))
    css = css.replace(statement, () => imported)
  }
  return css
}

const variants = ['solid', 'soft', 'outline', 'ghost']
const tones = ['accent', 'neutral', 'danger']

/** One button or link per variant and tone, with the given attributes. */
const row = (id: string, root: 'button' | 'link', attributes: string) =>
  `<div id="${id}">${variants
    .flatMap((variant) =>
      tones.map((tone) => {
        const shared = `data-variant="${variant}" data-tone="${tone}" ${attributes}`
        return root === 'button'
          ? `<button class="ghost-button" ${shared}>Save</button>`
          : `<a href="#" class="ghost-link" data-appearance="button" ${shared}>Save</a>`
      }),
    )
    .join('')}</div>`

/** What a person sees of each control: its colors, shadow, layer and cursor. */
const looks = (controls: Locator) =>
  controls.evaluateAll((elements) =>
    elements.map((element) => {
      const style = getComputedStyle(element)
      return {
        background: style.backgroundColor,
        border: style.borderColor,
        color: style.color,
        cursor: style.cursor,
        image: style.backgroundImage,
        layer: getComputedStyle(element, '::after').opacity,
        scale: style.scale,
        shadow: style.boxShadow,
      }
    }),
  )

const schemes = [
  { mode: 'light', forcedColors: 'none' },
  { mode: 'dark', forcedColors: 'none' },
  { mode: 'light', forcedColors: 'active' },
] as const

for (const { mode, forcedColors } of schemes) {
  const scheme = forcedColors === 'active' ? 'forced colors' : mode

  test(`a button with only aria-disabled looks disabled in ${scheme}`, async ({
    page,
  }) => {
    await page.emulateMedia({ forcedColors, reducedMotion: 'reduce' })
    await page.setContent(
      `<!doctype html><html><head><style>${await themeFile('default.css')}
        *, ::before, ::after { transition: none !important; }</style></head>
      <body><div class="ghost-theme" data-ghost-theme="default" data-ghost-mode="${mode}">
        ${row('disabled', 'button', 'disabled')}
        ${row('button', 'button', 'aria-disabled="true"')}
        ${row('pressed', 'button', 'aria-disabled="true" aria-pressed="true"')}
        ${row('link', 'link', 'aria-disabled="true"')}
        ${row('available', 'button', 'aria-disabled="false"')}
        ${row('rest', 'button', '')}
        ${row('loading', 'button', 'data-state="loading" aria-disabled="true"')}
        ${row('loading-trigger', 'button', 'data-state="closed" aria-busy="true" aria-disabled="true"')}
        ${row('loading-only', 'button', 'data-state="loading"')}
      </div></body></html>`,
    )
    const controls = (id: string) => page.locator(`#${id} > *`)
    const disabled = await looks(controls('disabled'))
    const rest = await looks(controls('rest'))
    expect(disabled).toHaveLength(variants.length * tones.length)
    expect(disabled).not.toEqual(rest)

    // A ghost button has no box at rest, so it gets none here. In forced colors
    // every button has a border.
    const drawn = variants.flatMap((variant) => tones.map(() => variant))
    for (const [index, { background, border }] of disabled.entries()) {
      if (forcedColors === 'active') break
      const hasBox = drawn[index] !== 'ghost'
      const clear = 'rgba(0, 0, 0, 0)'
      if (hasBox) expect(border).not.toBe(clear)
      else expect([background, border]).toEqual([clear, clear])
    }

    for (const id of ['button', 'pressed', 'link']) {
      expect(await looks(controls(id)), id).toEqual(disabled)
    }
    expect(await looks(controls('available'))).toEqual(rest)

    // A menu or tooltip trigger puts its own data-state on a loading button.
    const trigger = await looks(controls('loading-trigger'))
    expect(trigger).toEqual(rest)

    // The attribute adds nothing to a loading button.
    const loading = await looks(controls('loading'))
    expect(loading).toEqual(await looks(controls('loading-only')))
    expect(loading.map(({ cursor }) => cursor)).toEqual(
      loading.map(() => 'wait'),
    )
    expect(loading.map(({ background }) => background)).toEqual(
      rest.map(({ background }) => background),
    )

    const first = controls('button').first()
    await first.hover()
    expect((await looks(first))[0]).toEqual(disabled[0])
  })
}

test('a button with only aria-disabled keeps its focus ring', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setContent(
    `<!doctype html><html><head><style>${await themeFile('default.css')}</style></head>
    <body><div class="ghost-theme" data-ghost-theme="default">
      <button class="ghost-button">Save</button>
      <button class="ghost-button" aria-disabled="true">Undo</button>
    </div></body></html>`,
  )
  const ring = (control: Locator) =>
    control.evaluate((element) => {
      const style = getComputedStyle(element)
      return [style.outlineColor, style.outlineStyle, style.outlineWidth]
    })
  const save = page.getByRole('button', { name: 'Save' })
  const undo = page.getByRole('button', { name: 'Undo' })
  await page.keyboard.press('Tab')
  await expect(save).toBeFocused()
  const expected = await ring(save)
  expect(expected[1]).toBe('solid')
  await page.keyboard.press('Tab')
  await expect(undo).toBeFocused()
  expect(await ring(undo)).toEqual(expected)
})
