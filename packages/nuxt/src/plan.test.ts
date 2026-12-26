/** @vitest-environment node */
import { describe, expect, it } from 'vitest'

import { planGhostVueNuxt } from './plan'

describe('planGhostVueNuxt', () => {
  it('defaults to headless components and composables with no CSS', () => {
    const plan = planGhostVueNuxt()
    expect(plan.css).toEqual([])
    expect(plan.requiresThemes).toBe(false)
    expect(plan.components.length).toBeGreaterThan(100)
    expect(new Set(plan.components.map(({ from }) => from))).toEqual(
      new Set(['@ghostvue/vue']),
    )
    expect(plan.components).toContainEqual({
      name: 'GhostButton',
      from: '@ghostvue/vue',
    })
    expect(plan.composables).toContainEqual({
      name: 'useGhostId',
      from: '@ghostvue/vue',
    })
    expect(planGhostVueNuxt({})).toEqual(plan)
  })

  it('registers every component name exactly once in each mode', () => {
    for (const components of ['headless', 'themed'] as const) {
      const names = planGhostVueNuxt({ components }).components.map(
        ({ name }) => name,
      )
      expect(new Set(names).size, components).toBe(names.length)
    }
  })

  it('resolves themed wrappers to @ghostvue/themes and keeps headless-only utilities headless', () => {
    const plan = planGhostVueNuxt({ components: 'themed' })
    const from = new Map(plan.components.map(({ name, from }) => [name, from]))
    expect(from.get('GhostButton')).toBe('@ghostvue/themes')
    expect(from.get('GhostDialogContent')).toBe('@ghostvue/themes')
    expect(from.get('GhostPortal')).toBe('@ghostvue/vue')
    expect(from.get('GhostVisuallyHidden')).toBe('@ghostvue/vue')
    expect(plan.requiresThemes).toBe(true)
    // Themed components alone do not add a flagship stylesheet.
    expect(plan.css).toEqual([])
  })

  it('injects only the stylesheets that are opted into, once each', () => {
    const plan = planGhostVueNuxt({ css: ['calm', 'tokens', 'calm'] })
    expect(plan.css).toEqual([
      '@ghostvue/themes/calm.css',
      '@ghostvue/themes/tokens.css',
    ])
    expect(plan.requiresThemes).toBe(true)
    expect(plan.components.every(({ from }) => from === '@ghostvue/vue')).toBe(
      true,
    )
  })

  it('can disable components and composables', () => {
    const plan = planGhostVueNuxt({ components: false, composables: false })
    expect(plan.components).toEqual([])
    expect(plan.composables).toEqual([])
    expect(plan.requiresThemes).toBe(false)
  })

  it('rejects unknown modes and stylesheets instead of guessing', () => {
    expect(() =>
      planGhostVueNuxt({
        components: 'styled' as unknown as 'themed',
      }),
    ).toThrow(/Unknown components mode "styled"/)
    const css = ['dark'] as unknown as ['calm']
    expect(() => planGhostVueNuxt({ css })).toThrow(/Unknown stylesheet "dark"/)
  })

  it('loads the palette, the base and the recipes of each component with css: auto', () => {
    const plan = planGhostVueNuxt({
      components: 'themed',
      css: 'auto',
      theme: { palette: 'calm', density: 'compact' },
    })
    expect(plan.css).toEqual([
      '@ghostvue/themes/base.css',
      '@ghostvue/themes/calm.css',
    ])
    expect(plan.htmlAttrs).toEqual({
      'data-ghost-theme': 'calm',
      'data-ghost-density': 'compact',
    })
    const component = (name: string) =>
      plan.components.find((entry) => entry.name === name)
    // What a component needs comes before its own recipe.
    expect(component('GhostDatePicker')).toMatchObject({
      from: '@ghostvue/themes/components',
      css: expect.arrayContaining([
        '@ghostvue/themes/recipes/calendar.css',
      ]) as string[],
    })
    expect(component('GhostDatePicker')?.css?.at(0)).toBe(
      '@ghostvue/themes/base.css',
    )
    expect(component('GhostDatePicker')?.css?.at(-1)).toBe(
      '@ghostvue/themes/recipes/date-picker.css',
    )
    // An opt-in recipe styles the headless component.
    expect(component('GhostBoard')?.from).toBe('@ghostvue/vue')
    expect(component('GhostBoard')?.css?.at(-1)).toBe(
      '@ghostvue/themes/recipes/board.css',
    )
    expect(component('GhostPortal')).toEqual({
      name: 'GhostPortal',
      from: '@ghostvue/vue',
    })
    // Same tags as the plain themed mode.
    expect(plan.components.map(({ name }) => name)).toEqual(
      planGhostVueNuxt({ components: 'themed' }).components.map(
        ({ name }) => name,
      ),
    )
    // Nothing brings the stylesheet with every recipe.
    expect(
      plan.components.some(
        ({ from }) => (from as string) === '@ghostvue/themes',
      ),
    ).toBe(false)
  })

  it('uses the default palette with css: auto and no theme', () => {
    const plan = planGhostVueNuxt({ components: 'themed', css: 'auto' })
    expect(plan.css).toEqual([
      '@ghostvue/themes/base.css',
      '@ghostvue/themes/tokens.css',
    ])
    expect(plan.htmlAttrs).toEqual({ 'data-ghost-theme': 'default' })
  })

  it('needs themed components for css: auto', () => {
    for (const components of ['headless', false, undefined] as const) {
      expect(() =>
        planGhostVueNuxt({
          css: 'auto',
          ...(components === undefined ? {} : { components }),
        }),
      ).toThrow(/Set components: 'themed'/)
    }
  })

  it('leaves the mode out of the HTML with color mode', () => {
    const plan = planGhostVueNuxt({ theme: { colorMode: true } })
    expect(plan.colorMode).toBe(true)
    expect(plan.htmlAttrs).toEqual({ 'data-ghost-theme': 'default' })
    expect(
      planGhostVueNuxt({ theme: { colorMode: false, mode: 'dark' } }),
    ).toMatchObject({
      colorMode: false,
      htmlAttrs: { 'data-ghost-mode': 'dark' },
    })
  })

  it('writes theme attributes only when asked', () => {
    expect(planGhostVueNuxt({ css: ['calm'] })).not.toHaveProperty('htmlAttrs')
    expect(
      planGhostVueNuxt({ theme: { mode: 'dark' }, css: ['default'] }).htmlAttrs,
    ).toEqual({ 'data-ghost-theme': 'default', 'data-ghost-mode': 'dark' })
    expect(planGhostVueNuxt({ theme: {}, css: ['tokens'] }).htmlAttrs).toEqual({
      'data-ghost-theme': 'default',
    })
  })

  it('stops when no stylesheet loads the palette', () => {
    expect(() =>
      planGhostVueNuxt({ theme: { palette: 'calm' }, css: ['default'] }),
    ).toThrow(/theme.palette is 'calm', but ghostvue.css does not load it/)
    // The app loads its own file.
    expect(planGhostVueNuxt({ theme: { palette: 'calm' } })).toMatchObject({
      css: [],
      requiresThemes: false,
    })
  })

  it.each([
    [{ pallete: 'calm' }, /"pallete". Use one of: palette, mode, density/],
    [{ palette: 'sunset' }, /'default', 'calm', 'vibrant', 'mono'/],
    [{ mode: 'system' }, /Unknown theme.mode "system"/],
    [{ density: true }, /Unknown theme.density true/],
    [
      { colorMode: 'dark' },
      /Unknown theme.colorMode "dark". Use one of: true, false/,
    ],
    [{ mode: 'dark', colorMode: true }, /both set data-ghost-mode/],
    ['calm', /needs an object/],
    [null, /needs an object/],
  ])('rejects the theme %j', (theme, message) => {
    expect(() => planGhostVueNuxt({ theme: theme as object })).toThrow(message)
  })
})
