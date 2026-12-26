import { expect, test, type Page } from '@playwright/test'

import { builtInPaletteSheets } from '../../packages/themes/scripts/lib/define-theme.js'

/*
 * Nested themes in a browser without CSS `@scope`, such as Firefox before 146.
 * It ignores the generated rules that reach below a theme host. Rules for the hosts
 * themselves need no `@scope`, so a nested host still gets its own palette, mode
 * and density. An element that only sets a mode or a density keeps every value of
 * its host instead: no mix of two modes, and nothing from another palette.
 *
 * Every probe is compared with a plain host of the same settings, over all public
 * tokens and `color-scheme`. A probe that matches is as readable as that host.
 */
const sheets = builtInPaletteSheets()
const css = [sheets.shared, ...Object.values(sheets.differences)].map((sheet) =>
  sheet.replace(/\/\*[\s\S]*?\*\//g, ''),
)

/** The sheet as a browser without `@scope` reads it: such a block is dropped. */
function withoutScope(sheet: string): string {
  const start = sheet.indexOf('@scope')
  if (start === -1) return sheet
  let depth = 0
  let end = sheet.indexOf('{', start)
  do {
    if (sheet[end] === '{') depth += 1
    if (sheet[end] === '}') depth -= 1
    end += 1
  } while (depth > 0)
  return sheet.slice(0, start) + withoutScope(sheet.slice(end))
}

type Look = `${'default' | 'calm' | 'mono'} ${'light' | 'dark'} ${
  'unset' | 'compact' | 'spacious'}`

interface Probe {
  attributes: string
  look: Look
  /** What it falls back to without `@scope`, where that differs. */
  fallback?: Look
  children?: Record<string, Probe>
}

const palette = (name: string, rest = '') =>
  `data-ghost-theme="${name}" ${rest}`

const probes: Record<string, Probe> = {
  page: {
    attributes: 'class="ghost-theme" data-ghost-mode="light"',
    look: 'default light unset',
    children: {
      'nested mode': {
        attributes: 'data-ghost-mode="dark"',
        look: 'default dark unset',
        fallback: 'default light unset',
        children: {
          'palette in a nested mode': {
            attributes: palette('calm'),
            look: 'calm dark unset',
          },
        },
      },
      'nested density': {
        attributes: 'data-ghost-density="compact"',
        look: 'default light compact',
        fallback: 'default light unset',
      },
      'nested host': {
        attributes: 'class="ghost-theme" data-ghost-mode="dark"',
        look: 'default dark unset',
      },
      'nested palette': {
        attributes: palette('calm'),
        look: 'calm light unset',
        children: {
          'mode in a nested palette': {
            attributes: 'data-ghost-mode="dark"',
            look: 'calm dark unset',
            fallback: 'calm light unset',
          },
          'density in a nested palette': {
            attributes: 'data-ghost-density="spacious"',
            look: 'calm light spacious',
            fallback: 'calm light unset',
          },
          'first palette again': {
            attributes: palette(
              'default',
              'data-ghost-mode="dark" data-ghost-density="spacious"',
            ),
            look: 'default dark spacious',
          },
          'portal in a nested palette': {
            attributes: 'data-portal',
            look: 'calm light unset',
          },
        },
      },
      // Where a dialog or a menu lands that is teleported out of the nested parts.
      'portal at the end of the page': {
        attributes: 'data-portal',
        look: 'default light unset',
      },
    },
  },
  'dark page': {
    attributes: palette('mono', 'data-ghost-mode="dark"'),
    look: 'mono dark unset',
    children: {
      'light part of a dark page': {
        attributes: 'data-ghost-mode="light"',
        look: 'mono light unset',
        fallback: 'mono dark unset',
      },
    },
  },
}

function flatten(tree: Record<string, Probe>): [string, Probe][] {
  return Object.entries(tree).flatMap(([name, probe]) => [
    [name, probe] as [string, Probe],
    ...flatten(probe.children ?? {}),
  ])
}

const markup = (tree: Record<string, Probe>): string =>
  Object.entries(tree)
    .map(
      ([name, { attributes, children }]) =>
        `<div ${attributes} data-probe="${name}">${markup(children ?? {})}</div>`,
    )
    .join('')

const all = flatten(probes)
const looks = [
  ...new Set(all.flatMap(([, { look, fallback }]) => [look, fallback ?? look])),
]
const references = looks
  .map((look) => {
    const [name = '', mode = '', density = ''] = look.split(' ')
    return `<div ${palette(name, `data-ghost-mode="${mode}"`)} ${
      density === 'unset' ? '' : `data-ghost-density="${density}"`
    } data-probe="${look}"></div>`
  })
  .join('')

async function readTokens(page: Page, styles: string[]) {
  await page.setContent(
    `<!doctype html><html><head>${styles
      .map((sheet) => `<style>${sheet}</style>`)
      .join('')}</head><body>${markup(probes)}${references}</body></html>`,
  )
  const names = [
    'color-scheme',
    ...new Set(styles.join('').match(/--ghost-[\w-]+(?=:)/g)),
  ]
  expect(names.length).toBeGreaterThan(200)
  return page.evaluate(
    (properties) =>
      Object.fromEntries(
        [...document.querySelectorAll<HTMLElement>('[data-probe]')].map(
          (element) => {
            const style = getComputedStyle(element)
            return [
              element.dataset['probe'] ?? '',
              properties
                .map((name) => `${name}: ${style.getPropertyValue(name)}`)
                .join('\n'),
            ]
          },
        ),
      ),
    names,
  )
}

test('nested palettes, modes and densities with @scope', async ({ page }) => {
  const tokens = await readTokens(page, css)
  for (const [name, { look }] of all) {
    expect(tokens[name], name).toBe(tokens[look])
  }
  // The references differ, so a match says something.
  expect(new Set(looks.map((look) => tokens[look])).size).toBe(looks.length)
})

test('nested parts keep the look of their host without @scope', async ({
  page,
}) => {
  const fallback = css.map(withoutScope)
  expect(fallback.join('')).not.toContain('@scope')
  const tokens = await readTokens(page, fallback)
  for (const [name, { look, fallback: kept = look }] of all) {
    expect(tokens[name], name).toBe(tokens[kept])
  }
})

test('the roundness knob of a nested part needs @scope', async ({ page }) => {
  const radius = async (styles: string[]) => {
    await page.setContent(
      `<!doctype html><html><head>${styles
        .map((sheet) => `<style>${sheet}</style>`)
        .join('')}</head><body class="ghost-theme" data-ghost-mode="light">
        <div style="--ghost-roundness: 0"><p style="border-radius: var(--ghost-radius-md)">Sharp</p></div>
      </body></html>`,
    )
    return page
      .getByText('Sharp')
      .evaluate((element) => getComputedStyle(element).borderTopLeftRadius)
  }
  expect(await radius(css)).toBe('0px')
  expect(await radius(css.map(withoutScope))).toBe('6px')
})
