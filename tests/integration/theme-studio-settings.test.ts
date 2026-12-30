import { resolve } from 'node:path'

import ts from 'typescript'
import { describe, expect, it } from 'vitest'

import { fixedVariables } from '../../apps/docs/.vitepress/theme/theme-studio/all-settings'
import {
  fitsControl,
  searchControls,
  settingIds,
  studioControls,
  type MeasureControl,
} from '../../apps/docs/.vitepress/theme/theme-studio/controls'
import {
  generateTheme,
  toHexColor,
} from '../../apps/docs/.vitepress/theme/theme-studio/generate-theme'
import { parseWork } from '../../apps/docs/.vitepress/theme/theme-studio/saved-work'
import {
  changeStart,
  differingSettings,
  readSetting,
  resetSetting,
  sameValue,
  startingPoints,
  writeSetting,
  type StudioState,
} from '../../apps/docs/.vitepress/theme/theme-studio/settings'
import {
  defineTheme,
  DefineThemeError,
  FLAGSHIP_THEME_INPUTS,
  type DefineThemeInput,
} from '../../packages/themes/scripts/lib/define-theme.js'

/*
 * The settings of Theme Studio next to the `defineTheme` they are for: what one
 * has, the other must have too.
 */

/** The inputs of `defineTheme` by setting, with the texts that each takes. */
function readInputs(): Map<string, string[]> {
  const path = resolve('packages/themes/scripts/lib/define-theme.d.ts')
  const program = ts.createProgram([path], { strict: true })
  const checker = program.getTypeChecker()
  const file = program.getSourceFile(path)
  const module = file && checker.getSymbolAtLocation(file)
  const input =
    module &&
    checker
      .getExportsOfModule(module)
      .find(({ name }) => name === 'DefineThemeInput')
  if (!input) throw new Error(`${path} has no DefineThemeInput`)

  const properties = (type: ts.Type): [name: string, type: ts.Type][] =>
    checker
      .getPropertiesOfType(type)
      .map((property) => [
        property.name,
        checker.getNonNullableType(checker.getTypeOfSymbol(property)),
      ])
  const inputs = properties(checker.getDeclaredTypeOfSymbol(input)).flatMap(
    ([name, type]) =>
      name === 'status' || name === 'overrides'
        ? properties(type).map(
            ([entry, entryType]) => [`${name}.${entry}`, entryType] as const,
          )
        : [[name, type] as const],
  )
  return new Map(
    inputs.map(([id, type]) => [
      id,
      (type.isUnion() ? type.types : [type]).flatMap((option) =>
        option.isStringLiteral() ? [option.value] : [],
      ),
    ]),
  )
}

/** An empty field stands for what a theme makes of its other inputs. */
const canBeEmpty = new Set([
  'overrides.type.size.xl',
  'overrides.type.size.2xl',
  'overrides.type.size.3xl',
  'overrides.border.hairline.width',
])

describe('Theme Studio settings', () => {
  const inputs = readInputs()

  it('have a control for every input of defineTheme', () => {
    expect([...settingIds].sort()).toEqual([...inputs.keys()].sort())
  })

  it('offer every option of an input', () => {
    const choices = studioControls.flatMap((control) =>
      control.kind === 'choice'
        ? [[control.id, control.options.map(({ value }) => value).sort()]]
        : [],
    )
    const unions = [...inputs]
      .filter(([, options]) => options.length > 0)
      .map(([id, options]) => [id, options.sort()])
    expect(Object.fromEntries(choices)).toEqual(Object.fromEntries(unions))
  })

  it('show the value that defineTheme uses when an input is left out', () => {
    const bare = { name: 'acme', primary: '#0f766e' }
    const { css } = defineTheme(bare)
    const colorsAndTexts = ['text', 'font', 'seed', 'exact']
    const shown = studioControls.filter(
      ({ id, kind }) => !colorsAndTexts.includes(kind) && !canBeEmpty.has(id),
    )
    for (const { id } of shown) {
      const value = readSetting(bare, id)
      expect(value, id).toBeDefined()
      expect(defineTheme(writeSetting(bare, id, value)).css === css, id).toBe(
        true,
      )
    }
  })

  it('take the numbers that defineTheme takes, and no others', () => {
    const measures = studioControls.filter(
      (control) => control.kind === 'measure',
    )
    const refused = (amountFor: (control: MeasureControl) => number) => {
      const overrides = Object.fromEntries(
        measures.map((control) => {
          const amount = amountFor(control)
          return [
            control.id.slice('overrides.'.length),
            control.unit ? `${String(amount)}${control.unit}` : amount,
          ]
        }),
      )
      try {
        defineTheme({ name: 'acme', primary: '#0f766e', overrides })
        return []
      } catch (error) {
        if (!(error instanceof DefineThemeError)) throw error
        return error.failures.flatMap((failure) =>
          failure.kind === 'value' ? [failure.key] : [],
        )
      }
    }
    const all = measures.map(({ id }) => id.slice('overrides.'.length))
    expect(refused(({ min }) => min)).toEqual([])
    expect(refused(({ max }) => max)).toEqual([])
    expect(refused(({ min }) => min - 0.001).sort()).toEqual(all.sort())
    expect(refused(({ max }) => max + 0.001).sort()).toEqual(all.sort())
  })

  it('leave out only the variables that no theme changes', () => {
    const fixed = fixedVariables.flatMap(({ tokens }) => tokens)
    expect(fixed).toHaveLength(19)
    const valuesIn = (input: DefineThemeInput) => {
      const { tokens } = defineTheme(input)
      const values = new Map(tokens.map(({ name, value }) => [name, value]))
      return fixed.map((token) => [token, values.get(token)])
    }
    const plain = { name: 'acme', primary: '#0f766e' }
    const values = valuesIn(plain)
    expect(values.filter(([, value]) => value === undefined)).toEqual([])
    expect(
      valuesIn({
        name: 'acme',
        primary: '#b91c1c',
        neutralTint: '#7c2d12',
        ink: 'tinted',
        roundness: 0,
        density: 'compact',
        gradient: 'none',
        interactivity: 'expressive',
        motionIntensity: 0.2,
        chartScaleHue: 20,
      }),
    ).toEqual(values)
    for (const token of fixed) {
      expect(() =>
        defineTheme({ ...plain, overrides: { [token]: 1 } }),
      ).toThrow(`overrides cannot set "${token}"`)
    }
  })

  it('follow another setting without being changed themselves', () => {
    const bare = { name: 'acme', primary: '#0f766e' }
    const even = [0, 0, 1, 1] as const
    const changed = writeSetting(
      bare,
      'overrides.motion.easing.decelerate',
      even,
    )
    expect(readSetting(changed, 'overrides.motion.enter.easing')).toEqual(even)
    expect(differingSettings(settingIds, bare, changed)).toEqual([
      'overrides.motion.easing.decelerate',
    ])
  })

  it('compare curves, springs and features by their numbers', () => {
    expect(sameValue([0, 0, 1, 1], [0, 0, 1, 1])).toBe(true)
    expect(sameValue([0, 0, 1, 1], [0, 0, 1, 0])).toBe(false)
    expect(sameValue({ kern: 1 }, { kern: 1, liga: 1 })).toBe(false)
    expect(sameValue({ kern: 1 }, undefined)).toBe(false)
  })

  it('start from the inputs of the built-in themes', () => {
    const { calm, vibrant, mono } = startingPoints
    const name = 'built-in'
    expect(
      [calm, vibrant, mono].map(({ settings }) => ({ ...settings, name })),
    ).toEqual(FLAGSHIP_THEME_INPUTS.map((input) => ({ ...input, name })))
  })

  it('name real tokens for the colors that stand for a setting', () => {
    const answer = generateTheme(defineTheme, startingPoints.default.settings)
    if (!('colors' in answer)) throw new Error('The theme is not valid')
    for (const control of studioControls) {
      if ('token' in control) {
        expect(answer.colors, control.id).toHaveProperty([control.token])
      }
    }
  })

  it('turn the generated colors into the hex colors of the generator', () => {
    const { css, tokens } = defineTheme(startingPoints.default.settings)
    const hairline = tokens.find(({ name }) => name === 'border.hairline')
    const light = String(hairline?.value.light)
    // An exact color with the converted value gives the same edge.
    expect(light).toMatch(/^oklch/)
    expect(css).toContain(light)
    expect(toHexColor(light)).toBe('#1a23302e')
    expect(toHexColor('oklch(0.62796 0.25768 29.2339)')).toBe('#ff0000')
    expect(toHexColor('#ABCDEF')).toBe('#abcdef')
    expect(toHexColor('CanvasText')).toBeUndefined()
  })

  it('stay on another starting point when they were changed', () => {
    let state: StudioState = {
      start: 'calm',
      settings: {
        ...startingPoints.calm.settings,
        primary: '#0f766e',
        status: { info: '#0ea5e9' },
      },
    }
    state = changeStart(settingIds, state, 'mono')
    expect(state).toEqual({
      start: 'mono',
      settings: {
        ...startingPoints.mono.settings,
        primary: '#0f766e',
        status: { info: '#0ea5e9' },
      },
    })

    state = resetSetting(state, 'primary')
    state = resetSetting(state, 'status.info')
    expect(state.settings).toEqual(startingPoints.mono.settings)
  })

  it('are found by their label, purpose and section', () => {
    const find = (query: string) =>
      searchControls(query)
        .flatMap(({ sections }) => sections)
        .flatMap(({ groups }) => groups)
        .flatMap(({ controls }) => controls.map(({ id }) => id))
    expect(find('radius')).toEqual(['roundness'])
    expect(find('  DARK paper ')).toEqual(['print'])
    expect(find('toast')).toHaveLength(7)
    expect(find('text.muted')).toEqual(['overrides.text.muted'])
    expect(find('')).toEqual(settingIds)
    expect(find('nothing like this')).toEqual([])
  })

  it('say why a variable stays fixed when someone looks for it', () => {
    const [level] = searchControls('control.touch.min')
    expect(level?.sections.flatMap(({ fixed }) => fixed ?? [])).toMatchObject([
      { tokens: ['control.touch.min'] },
    ])
  })
})

describe('Saved work of Theme Studio', () => {
  it.each([
    ['overrides.type.size.md', 16],
    ['overrides.type.size.md', 'large'],
    ['overrides.type.weight.bold', '800'],
    ['overrides.type.feature.default', [1]],
    ['overrides.type.feature.default', { kern: 'on' }],
    ['overrides.motion.enter.easing', [0, 0, 1]],
    ['overrides.motion.spring.snappy', { stiffness: 400, damping: 30, url: 1 }],
    ['overrides.motion.spring.snappy', { stiffness: 400 }],
  ])('has no %s of %j', (id, value) => {
    const control = studioControls.find((entry) => entry.id === id)
    expect(control && fitsControl(control, value)).toBe(false)
  })

  it('is read as it was written', () => {
    const work = {
      state: {
        start: 'vibrant',
        settings: {
          name: 'acme',
          primary: 292,
          status: { info: '#0ea5e9' },
          overrides: {
            'text.muted': { light: '#475569', dark: '#cbd5e1' },
            'type.size.md': '1rem',
            'type.weight.bold': 800,
            'type.feature.default': { ss01: 1 },
            'motion.enter.easing': [0, 0, 1, 1],
            'motion.spring.snappy': { stiffness: 400, damping: 30 },
          },
        },
      },
      shown: { name: 'acme', primary: '#0f766e' },
    }
    expect(parseWork(JSON.stringify(work))).toEqual(work)
  })

  it('loses only what no control can show', () => {
    const settings = {
      name: 'acme',
      primary: '#0f766e',
      roundness: 'very',
      density: 'compact',
      status: { info: 200, brand: 'red' },
      overrides: { 'text.muted': { light: '#475569' }, unknown: 1 },
      url: 'https://example.com',
    }
    expect(
      parseWork(JSON.stringify({ state: { start: 'calm', settings } })),
    ).toEqual({
      state: {
        start: 'calm',
        settings: {
          name: 'acme',
          primary: '#0f766e',
          density: 'compact',
          status: { info: 200 },
        },
      },
    })
  })

  it.each([
    null,
    '',
    '{',
    'null',
    '{"state":{}}',
    '{"state":{"start":"toString","settings":{"name":"a","primary":1}}}',
    '{"state":{"start":"calm","settings":{"primary":1}}}',
  ])('is left out when it is %s', (text) => {
    expect(parseWork(text)).toBeUndefined()
  })
})
