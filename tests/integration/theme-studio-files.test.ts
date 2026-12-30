import { runInNewContext } from 'node:vm'

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { settingIds } from '../../apps/docs/.vitepress/theme/theme-studio/controls'
import { setupSteps } from '../../apps/docs/.vitepress/theme/theme-studio/files/app-setup'
import {
  readTheme,
  type ReadTheme,
} from '../../apps/docs/.vitepress/theme/theme-studio/files/read-theme'
import {
  toCssFile,
  toJsonFile,
  toLink,
  toPaletteFile,
  toScript,
} from '../../apps/docs/.vitepress/theme/theme-studio/files/theme-file'
import { generateTheme } from '../../apps/docs/.vitepress/theme/theme-studio/generate-theme'
import {
  nearestStart,
  startingPoints,
  type ThemeSettings,
} from '../../apps/docs/.vitepress/theme/theme-studio/settings'
import { useThemeStudio } from '../../apps/docs/.vitepress/theme/theme-studio/use-theme-studio'
import {
  checkPaletteSheet,
  defineTheme,
  DefineThemeError,
} from '../../packages/themes/scripts/lib/define-theme.js'

/*
 * Themes that leave Theme Studio and come back, without its page. The page is in
 * tests/e2e/docs-theme-studio-files.spec.ts.
 */

const PAGE = 'https://ghostvue.dev/themes/studio'

const generate = (settings: ThemeSettings) =>
  Promise.resolve(generateTheme(defineTheme, settings))

/** Every kind of setting, and font names that could end a comment or a string. */
const brand: ThemeSettings = {
  overrides: {
    'text.muted': { light: '#475569', dark: '#cbd5e1' },
    'border.hairline': { light: '#1a23302e', dark: '#ffffff1f' },
    'surface.bg': { light: '#fffdf8', dark: '#12100c' },
    'type.size.md': '1rem',
    'type.weight.bold': 650,
    'type.feature.default': { kern: 1, ss01: 0 },
    'motion.enter.easing': [0.34, 1.56, 0.64, 1],
    'motion.spring.snappy': { stiffness: 400, damping: 30 },
  },
  monoFamily: `"It's */ Müller\u2028Mono", monospace`,
  fontFamily: '\'A "quoted" */ /* name\', system-ui, sans-serif',
  status: { info: 200, danger: '#be123c' },
  primary: '#0f766e',
  name: 'acme-2',
  neutralTint: 'none',
  roundness: 0.35,
  density: 'compact',
  motionIntensity: 0,
}

function exported(settings: ThemeSettings, version = '0.10.0') {
  const { css, paletteCss } = defineTheme(settings)
  return { settings, css, paletteCss, version }
}

async function open(text: string): Promise<ReadTheme> {
  const theme = await readTheme(text, generate)
  if ('problem' in theme) throw new Error(theme.problem)
  return theme
}

async function problemOf(text: string): Promise<string | undefined> {
  const theme = await readTheme(text, generate)
  return 'problem' in theme ? theme.problem : undefined
}

/** What `defineTheme` gets when the exported script runs, and what it writes. */
function runScript(script: string) {
  const calls: ThemeSettings[] = []
  const files: Record<string, string> = {}
  runInNewContext(script.replace(/^import .*$/gm, ''), {
    defineTheme: (input: ThemeSettings) => {
      calls.push(input)
      return defineTheme(input)
    },
    writeFileSync: (path: string, text: string) => {
      files[path] = text
    },
  })
  return { calls, files }
}

describe('A theme exported from Theme Studio', () => {
  it.each([
    ['an own theme', brand] as const,
    ...Object.entries(startingPoints).map(
      ([id, { settings }]) => [id, settings] as const,
    ),
  ])('comes back the same from every format: %s', async (_, settings) => {
    const theme = exported(settings)
    const { version, ...fromCss } = await open(toCssFile(theme))
    expect(fromCss).toEqual({ settings, leftOut: [] })
    expect(version).toBe('0.10.0')
    for (const text of [
      toPaletteFile(theme),
      toJsonFile(settings),
      toLink(settings, PAGE),
      // What an editor, Windows or a tool can do to a file.
      `\uFEFF${toCssFile(theme).replaceAll('\n', '\r\n')}`,
      toCssFile(theme).replace('}\n */', '} */'),
      `  ${toJsonFile(settings)}\n`,
      toCssFile(theme).split('\n').join(' '),
    ]) {
      expect((await open(text)).settings).toEqual(settings)
    }
    const { calls, files } = runScript(toScript(settings, 'src'))
    expect(calls).toEqual([settings])
    expect(files).toEqual({ [`src/${settings.name}.css`]: theme.css })
  })

  it('is what defineTheme makes, below one comment', () => {
    const theme = exported(brand)
    const css = toCssFile(theme)
    // The first end of a comment is the one that is meant.
    const end = css.indexOf('*/') + '*/\n'.length
    expect(css.slice(end)).toBe(theme.css)
    expect(css.slice(0, end)).toMatch(
      /^\/\*\n \* Theme "acme-2", made with GhostVue Theme Studio \(@ghostvue\/themes 0\.10\.0\)\.\n \* Open this file in https:\/\/ghostvue\.dev\/themes\/studio /,
    )

    const palette = toPaletteFile(theme)
    expect(() => {
      checkPaletteSheet(palette)
    }).not.toThrow()
    const [stamp = ''] = palette.split('\n')
    const rest = palette.slice(palette.indexOf('*/', stamp.length) + 3)
    expect(`${stamp}\n${rest}`).toBe(theme.paletteCss)
  })

  it('does not depend on the order of the changes', () => {
    const reversed = Object.fromEntries(
      Object.entries({
        ...brand,
        overrides: Object.fromEntries(
          Object.entries(brand.overrides ?? {}).reverse(),
        ),
      }).reverse(),
    ) as unknown as ThemeSettings
    expect(toCssFile(exported(reversed))).toBe(toCssFile(exported(brand)))
    expect(Object.keys(JSON.parse(toJsonFile(reversed)) as object)).toEqual([
      'name',
      'primary',
      'neutralTint',
      'status',
      'roundness',
      'density',
      'fontFamily',
      'monoFamily',
      'motionIntensity',
      'overrides',
    ])
  })

  it('has a link of plain signs that keeps to the page', () => {
    const link = toLink(brand, `${PAGE}?a=1#theme=old`)
    expect(link).toMatch(
      /^https:\/\/ghostvue\.dev\/themes\/studio\?a=1#theme=[\w-]+$/,
    )
  })

  it('names the fonts that the app has to load', () => {
    const last = (settings: ThemeSettings) =>
      setupSteps('vite', settings).at(-1)?.text
    expect(last(brand)).toMatch(/^Load A "quoted" \*\/ \/\* name and It's/)
    const plain = { name: 'acme', primary: 1 }
    for (const fontFamily of [
      undefined,
      'system-ui, sans-serif',
      'Charter, "Bitstream Charter", "Sitka Text", Cambria, serif',
    ]) {
      expect(last({ ...plain, fontFamily })).toMatch(/^Turn the theme on/)
    }
    expect(last({ ...plain, monoFamily: ' Fira Code , monospace' })).toMatch(
      /^Load Fira Code, /,
    )
  })
})

describe('A theme opened in Theme Studio', () => {
  it('loses only what is unknown or wrong, by name', async () => {
    const settings = {
      name: 'Not a name',
      primary: '#0f766e',
      roundness: 7,
      density: 'huge',
      fontFamily: 'x; } body { display: none',
      status: { info: 'url(https://example.com)', success: 150, brand: 'red' },
      overrides: {
        'text.muted': { light: '#475569' },
        'surface.bg': { light: '#fffdf8', dark: 'var(--x)' },
        'border.default': { light: '#ddd0b8', dark: '#3d3222' },
        'no.such.token': 1,
      },
      __proto__: null,
      gradient: 'none',
      plugins: ['x'],
    }
    const { settings: kept, leftOut } = await open(JSON.stringify(settings))
    expect(kept).toEqual({
      name: 'my-theme',
      primary: '#0f766e',
      status: { success: 150 },
      overrides: { 'border.default': { light: '#ddd0b8', dark: '#3d3222' } },
      gradient: 'none',
    })
    expect([...leftOut].sort()).toEqual(
      [
        'Theme name',
        'Corners',
        'Density',
        'Text font',
        'Info',
        'status.brand',
        'Secondary text',
        'Page',
        'overrides.no.such.token',
        'plugins',
      ].sort(),
    )
    expect(() => defineTheme(kept)).not.toThrow()
  })

  it('keeps colors that are only too close to each other', async () => {
    const settings = {
      name: 'acme',
      primary: '#0f766e',
      overrides: { 'text.muted': { light: '#e2e8f0', dark: '#cbd5e1' } },
    }
    expect(() => defineTheme(settings)).toThrow(DefineThemeError)
    expect(await open(JSON.stringify(settings))).toEqual({
      settings,
      leftOut: [],
    })
  })

  it('does not follow a prototype out of the settings', async () => {
    const { settings, leftOut } = await open(
      '{"primary":1,"__proto__":{"density":"compact"},"overrides":{"__proto__":{"light":"#000","dark":"#fff"}},"constructor":1}',
    )
    expect(settings).toEqual({ name: 'my-theme', primary: 1 })
    expect(Object.getPrototypeOf(settings)).toBe(Object.prototype)
    expect(leftOut).toEqual([
      'Theme name',
      '__proto__',
      'overrides.__proto__',
      'constructor',
    ])
  })

  const css = toCssFile(exported(brand))
  const link = toLink(brand, PAGE)
  it.each([
    ['', /nothing to open/],
    [defineTheme(brand).css, /no theme settings/],
    ['body { color: red }', /no theme settings/],
    [toScript(brand, 'src'), /no theme settings/],
    [css.slice(0, 260), /settings are damaged or cut off/],
    [toJsonFile(brand).slice(0, -10), /settings are damaged or cut off/],
    [link.slice(0, -7), /settings are damaged or cut off/],
    [`${link}%20%22`, /settings are damaged or cut off/],
    [`${PAGE}#theme=`, /settings are damaged or cut off/],
    [PAGE, /no theme in it/],
    ['https://example.com/#theme', /no theme in it/],
    ['{"name":"some-package","version":"1.0.0"}', /not a theme/],
    ['{"compilerOptions":{}}', /not a theme/],
    [`${PAGE}#theme=${btoa('[1]')}`, /not a theme/],
    [`{"primary":1,"name":"${'a'.repeat(1_000_000)}"}`, /too large/],
  ])('says why nothing opens (%#)', async (text, problem) => {
    expect(await problemOf(text)).toMatch(problem)
  })

  it('takes no more than two colors for an exact color', async () => {
    // A worker cannot take a value this deep, and would never answer again.
    const deep = '['.repeat(5_000) + ']'.repeat(5_000)
    const { settings, leftOut } = await open(
      `{"name":"acme","primary":1,"overrides":{"surface.bg":{"light":"#fff","dark":"#000","x":${deep}}}}`,
    )
    expect(settings).toEqual({ name: 'acme', primary: 1 })
    expect(leftOut).toEqual(['Page'])
  })

  it('reads a large file at once, whatever is in it', async () => {
    const start = performance.now()
    await problemOf(`ghostvue-theme-settings: ${'*/\u2028x'.repeat(200_000)}`)
    expect(performance.now() - start).toBeLessThan(1_000)
  })

  it('opens nothing without a generator', async () => {
    const message = 'The theme generator did not start.'
    const failures = [{ kind: 'value', input: '', message }] as const
    expect(await readTheme(link, () => Promise.resolve({ failures }))).toEqual({
      problem: message,
    })
  })

  it('goes on from the starting point that it differs least from', () => {
    const near = (settings: ThemeSettings) => nearestStart(settingIds, settings)
    for (const [id, { settings }] of Object.entries(startingPoints)) {
      expect(near(settings)).toBe(id)
      expect(near({ ...settings, name: 'acme', primary: '#0f766e' })).toBe(id)
    }
    expect(near({ name: 'acme', primary: '#0f766e' })).toBe('default')
  })
})

describe('Opening in the Studio', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    window.localStorage.clear()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  async function startStudio() {
    const studio = useThemeStudio(generate, () => Promise.resolve(20))
    studio.open()
    studio.set('primary', '#be123c')
    await vi.advanceTimersByTimeAsync(0)
    return studio
  }

  it('replaces the work in one step that can be undone', async () => {
    const studio = await startStudio()
    const before = studio.state.value
    expect(await studio.openTheme(toCssFile(exported(brand)))).toBe('opened')
    await vi.advanceTimersByTimeAsync(0)
    expect(studio.state.value.settings).toEqual(brand)
    expect(studio.shown.value?.css).toBe(defineTheme(brand).css)
    expect(studio.message.value).toBe('acme-2 is open. You can undo this.')
    expect(studio.opened.value).toMatchObject({ fromLink: false, leftOut: [] })

    studio.undo()
    expect(studio.state.value).toBe(before)
    expect(studio.opened.value).toBeUndefined()
  })

  it('changes nothing when a file or a link is damaged', async () => {
    const studio = await startStudio()
    const before = studio.state.value
    expect(await studio.openTheme('{')).toEqual({
      problem: expect.stringMatching(/damaged/) as string,
    })
    expect(studio.linkProblem.value).toBe('')
    await studio.openLink('#theme=%%%')
    expect(studio.linkProblem.value).toMatch(/damaged/)
    await vi.advanceTimersByTimeAsync(0)
    expect(studio.message.value).toMatch(/^The link did not open\. /)
    expect(studio.state.value).toBe(before)

    await studio.openLink(toLink(brand, PAGE))
    expect(studio.linkProblem.value).toBe('')
    expect(studio.opened.value?.fromLink).toBe(true)
    studio.dismissOpened()
    expect(studio.opened.value).toBeUndefined()
    expect(studio.state.value.settings).toEqual(brand)
  })

  it('brings the own work back after a link and a reload', async () => {
    const before = (await startStudio()).state.value
    const visit = () => {
      const studio = useThemeStudio(generate, () => Promise.resolve(20))
      studio.open()
      return studio
    }
    const other = { name: 'other', primary: 200 }
    await visit().openLink(toLink(brand, PAGE))
    await visit().openLink(toLink(other, PAGE))
    const studio = visit()
    studio.set('roundness', 0.5)
    expect(studio.state.value.settings).toEqual({ ...other, roundness: 0.5 })
    for (const settings of [other, brand, before.settings]) {
      studio.undo()
      expect(studio.state.value.settings).toEqual(settings)
    }
    expect(studio.canUndo.value).toBe(false)
  })

  it('promises an undo only where there is one', async () => {
    const studio = await startStudio()
    const link = toLink(studio.state.value.settings, PAGE)
    studio.undo()
    studio.redo()
    await studio.openLink(link)
    await vi.advanceTimersByTimeAsync(0)
    expect(studio.message.value).toBe('my-theme is open.')
    expect(studio.opened.value?.replaced).toBe(false)
  })

  it('opens only the last of several, and none after a cancel', async () => {
    const studio = await startStudio()
    // It has to be made twice, because of the wrong value.
    const slow = studio.openTheme('{"name":"slow","primary":1,"roundness":9}')
    const fast = studio.openTheme('{"name":"fast","primary":1}')
    expect(await Promise.all([slow, fast])).toEqual(['outdated', 'opened'])
    expect(studio.state.value.settings.name).toBe('fast')

    const canceled = studio.openTheme('{"name":"late","primary":1}')
    studio.stopOpening()
    expect(await canceled).toBe('outdated')
    expect(studio.state.value.settings.name).toBe('fast')
  })
})
