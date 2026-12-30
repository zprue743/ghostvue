import { resolve } from 'node:path'

import ts from 'typescript'
import { describe, expect, it } from 'vitest'

import {
  searchControls,
  settingIds,
  studioControls,
} from '../../apps/docs/.vitepress/theme/theme-studio/controls'
import {
  generateTheme,
  toHexColor,
} from '../../apps/docs/.vitepress/theme/theme-studio/generate-theme'
import { parseWork } from '../../apps/docs/.vitepress/theme/theme-studio/saved-work'
import {
  changeStart,
  readSetting,
  resetSetting,
  startingPoints,
  writeSetting,
  type StudioState,
} from '../../apps/docs/.vitepress/theme/theme-studio/settings'
import {
  defineTheme,
  FLAGSHIP_THEME_INPUTS,
} from '../../packages/themes/scripts/lib/define-theme.js'

/*
 * The settings of Theme Studio next to the `defineTheme` they are for: what one
 * has, the other must have too.
 */

/**
 * Tokens of `overrides` that Theme Studio has no control for yet. A new input
 * that belongs in neither place fails the test, so add a control for it.
 */
const withoutControl = `
  action.primary.bg action.primary.fg action.neutral.bg action.neutral.fg
  action.danger.bg action.danger.fg
  chart.series.0 chart.series.1 chart.series.2 chart.series.3 material.glass.bg
  type.size.xs type.size.sm type.size.md type.size.lg type.size.xl type.size.2xl
  type.size.3xl type.weight.regular type.weight.medium type.weight.semibold
  type.weight.bold action.label.weight type.letter.tight type.letter.normal
  type.letter.wide action.label.letter type.line.tight type.line.snug
  type.line.normal action.label.line type.feature.default motion.easing.standard
  motion.easing.decelerate motion.easing.accelerate motion.enter.easing
  motion.exit.easing motion.spring.gentle motion.spring.snappy
  motion.spring.bouncy interactive.leave.spring motion.translate motion.scale
  motion.press.scale state.layer.hover state.layer.press state.layer.selected
  state.layer.dragged state.mix.soft state.mix.border track.thickness.sm
  track.thickness.md track.thickness.lg track.thumb.sm track.thumb.md
  track.thumb.lg material.glass.blur material.glass.saturate
  material.glass.noise.opacity material.grain.noise.opacity
  action.disabled.opacity action.spinner.opacity action.icon.size
  action.spinner.size action.spinner.width border.hairline.width
  focus.ring.width focus.ring.offset interactive.tilt.max
  interactive.magnetic.distance interactive.lens.size space.inset.2xs
`
  .trim()
  .split(/\s+/)
  .map((token) => `overrides.${token}`)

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

describe('Theme Studio settings', () => {
  const inputs = readInputs()

  it('have a control for every input of defineTheme', () => {
    expect([...settingIds, ...withoutControl].sort()).toEqual(
      [...inputs.keys()].sort(),
    )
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
    for (const { id, kind } of studioControls) {
      if (kind !== 'choice' && kind !== 'amount') continue
      const value = readSetting(bare, id)
      expect(value, id).toBeDefined()
      expect(defineTheme(writeSetting(bare, id, value)).css === css, id).toBe(
        true,
      )
    }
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
      searchControls(query).flatMap(({ groups }) =>
        groups.flatMap(({ controls }) => controls.map(({ id }) => id)),
      )
    expect(find('radius')).toEqual(['roundness'])
    expect(find('  DARK paper ')).toEqual(['print'])
    expect(find('toast')).toHaveLength(4)
    expect(find('text.muted')).toEqual(['overrides.text.muted'])
    expect(find('')).toEqual(settingIds)
    expect(find('nothing like this')).toEqual([])
  })
})

describe('Saved work of Theme Studio', () => {
  it('is read as it was written', () => {
    const work = {
      state: {
        start: 'vibrant',
        settings: {
          name: 'acme',
          primary: 292,
          status: { info: '#0ea5e9' },
          overrides: { 'text.muted': { light: '#475569', dark: '#cbd5e1' } },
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
