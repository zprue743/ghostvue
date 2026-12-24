import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import { expect, test, type Page } from '@playwright/test'

import { defineTheme } from '../../packages/themes/scripts/lib/define-theme.js'

/*
 * Shared palette sheet equivalence (ADR 0008, "Amendment (approved): shared
 * palette sheet"). The shared sheet plus one difference sheet per palette
 * must compute the same token values as today's full sheets, whichever
 * order the sheets load in. A smaller matrix than the ADR measurement:
 * four palettes (`default`, two flagships, and a defineTheme palette whose
 * fontFamily overrides a shared property), mode and density on and above the
 * host, and probes for mode and density islands and a nested host of another
 * palette, read under light, dark, reduced-motion plus forced-colors, and
 * print.
 */

const generated = resolve(process.cwd(), 'packages/themes/src/generated')
const read = (path: string) => readFile(resolve(generated, path), 'utf8')

// Overrides shared --ghost-type-family-sans / --ghost-action-label-family,
// so it covers a palette-layer declaration beating a shared one. The focus
// override gives both modes one color: the shared sheet still declares that
// property per mode, so the palette has to as well.
const orchid = defineTheme({
  name: 'orchid',
  primary: 'oklch(0.55 0.2 320)',
  neutralTint: 'none',
  density: 'spacious',
  gradient: 'aurora',
  fontFamily: '"Inter", system-ui, sans-serif',
  ink: 'tinted',
  overrides: { 'border.focus': { light: '#a855f7', dark: '#a855f7' } },
})

const palettes = ['default', 'calm', 'mono', 'orchid'] as const
type Palette = (typeof palettes)[number]

async function fullSheet(name: Palette) {
  if (name === 'orchid') return orchid.css
  return read(name === 'default' ? 'tokens.css' : `${name}.css`)
}

async function differenceSheet(name: Palette) {
  return name === 'orchid' ? orchid.paletteCss : read(`palettes/${name}.css`)
}

function hostMarkup(palette: Palette, index: number) {
  const nested = palettes[(index + 1) % palettes.length] ?? 'default'
  return `
    <div data-probe class="ghost-theme" data-ghost-theme="${palette}" HOST_ATTRS>
      <span data-probe>child</span>
      <section data-probe data-ghost-mode="light"><span data-probe>light island</span></section>
      <section data-probe data-ghost-mode="dark"><span data-probe>dark island</span></section>
      <section data-probe data-ghost-density="spacious"><span data-probe>spacious island</span></section>
      <div data-probe data-ghost-theme="${nested}"><span data-probe>nested host</span></div>
    </div>`
}

function fixture() {
  const hosts: string[] = []
  for (const [index, palette] of palettes.entries()) {
    for (const mode of ['', 'data-ghost-mode="dark"']) {
      for (const density of ['', 'data-ghost-density="compact"']) {
        const host = hostMarkup(palette, index).replace(
          'HOST_ATTRS',
          `${mode} ${density}`,
        )
        hosts.push(host, `<div data-ghost-mode="dark">${host}</div>`)
      }
    }
  }
  return `<!doctype html><html><body>${hosts.join('\n')}</body></html>`
}

/** Every custom property and `color-scheme` that a full sheet declares. */
async function sheetProperties() {
  const names = new Set<string>()
  for (const palette of palettes) {
    for (const match of (await fullSheet(palette)).matchAll(
      /^\s*(--[\w-]+|color-scheme): /gm,
    )) {
      names.add(match[1] ?? '')
    }
  }
  return [...names].sort()
}

const mediaStates = [
  { label: 'light', media: { colorScheme: 'light' } },
  { label: 'dark', media: { colorScheme: 'dark' } },
  {
    label: 'reduced motion, forced colors',
    media: {
      colorScheme: 'dark',
      reducedMotion: 'reduce',
      forcedColors: 'active',
    },
  },
  { label: 'print', media: { media: 'print', colorScheme: 'dark' } },
] as const

/** Computed values of every probe, per media state. */
async function measure(page: Page, sheets: string[], properties: string[]) {
  await page.setContent(fixture())
  for (const css of sheets) await page.addStyleTag({ content: css })
  const results: Record<string, string[]> = {}
  for (const state of mediaStates) {
    await page.emulateMedia({
      media: 'screen',
      reducedMotion: 'no-preference',
      forcedColors: 'none',
      ...state.media,
    })
    results[state.label] = await page.evaluate((names) => {
      const values: string[] = []
      for (const element of document.querySelectorAll('[data-probe]')) {
        const style = getComputedStyle(element)
        for (const name of names) values.push(style.getPropertyValue(name))
      }
      return values
    }, properties)
  }
  return results
}

function differences(
  expected: Record<string, string[]>,
  actual: Record<string, string[]>,
) {
  let count = 0
  for (const [label, values] of Object.entries(expected)) {
    values.forEach((value, index) => {
      if (actual[label]?.[index] !== value) count += 1
    })
  }
  return count
}

const LAYER_ORDER = '@layer ghostvue-theme.shared, ghostvue-theme.palette;'

test.describe('shared palette sheet', () => {
  test('matches the full sheets with the shared sheet first or last', async ({
    page,
  }) => {
    const properties = await sheetProperties()
    const full = await Promise.all(palettes.map(fullSheet))
    const diffs = await Promise.all(palettes.map(differenceSheet))
    const shared = await read('palettes/shared.css')

    const expected = await measure(page, full, properties)
    const valueCount = Object.values(expected).flat().length
    expect(valueCount).toBeGreaterThan(100_000)

    const pages = {
      'shared first': [shared, ...diffs],
      'differences reversed, shared last': [...diffs].reverse().concat(shared),
      // Full default and orchid sheets next to difference sheets for the rest.
      mixed: [
        full[0] ?? '',
        diffs[1] ?? '',
        diffs[2] ?? '',
        full[3] ?? '',
        shared,
      ],
    }
    for (const [label, sheets] of Object.entries(pages)) {
      expect(
        differences(expected, await measure(page, sheets, properties)),
        label,
      ).toBe(0)
    }
  })

  test('detects a missing shared sheet and a missing layer order', async ({
    page,
  }) => {
    const properties = await sheetProperties()
    const full = await Promise.all(palettes.map(fullSheet))
    const diffs = await Promise.all(palettes.map(differenceSheet))
    const shared = await read('palettes/shared.css')
    const expected = await measure(page, full, properties)

    // Negative controls: without these, the check above would prove nothing.
    expect(
      differences(expected, await measure(page, diffs, properties)),
    ).toBeGreaterThan(0)
    const unordered = [...diffs]
      .reverse()
      .concat(shared)
      .map((css) => css.replace(LAYER_ORDER, ''))
    expect(
      differences(expected, await measure(page, unordered, properties)),
    ).toBeGreaterThan(0)
  })
})
