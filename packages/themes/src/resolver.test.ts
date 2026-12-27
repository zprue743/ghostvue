import * as headless from '@ghostvue/vue'
import { describe, expect, it } from 'vitest'

import * as themed from './components'
import {
  GhostVueThemesResolver,
  type GhostVueThemesResolverOptions,
} from './resolver'

const { resolve } = GhostVueThemesResolver()

const stylesheets = (...slugs: string[]) => [
  '@ghostvue/themes/base.css',
  ...slugs.map((slug) => `@ghostvue/themes/recipes/${slug}.css`),
]

/** `Ghost*` exports that are components. */
const componentsOf = (module: object) =>
  Object.entries(module).flatMap(([name, value]) =>
    /^Ghost[A-Z]/.test(name) && typeof value === 'object' ? [name] : [],
  )

describe('GhostVueThemesResolver', () => {
  it('brings the recipes that a component builds on before its own', () => {
    expect(resolve('GhostBadge')).toEqual({
      name: 'GhostBadge',
      from: '@ghostvue/themes/components',
      sideEffects: stylesheets('badge'),
    })
    expect(resolve('GhostDatePickerInput')?.sideEffects).toEqual(
      stylesheets('dialog', 'calendar', 'date-picker'),
    )
  })

  it('counts a recipe that only some props or parts need', () => {
    expect(resolve('GhostLink')?.sideEffects).toEqual(
      stylesheets('button', 'link'),
    )
    expect(resolve('GhostScrollSpy')?.sideEffects).toEqual(
      stylesheets('button', 'link', 'scroll-spy'),
    )
    expect(resolve('GhostBreadcrumb')?.sideEffects).toEqual(
      stylesheets('popover', 'breadcrumb'),
    )
  })

  it('takes headless components from @ghostvue/vue, with an opt-in recipe', () => {
    expect(resolve('GhostDataGrid')).toEqual({
      name: 'GhostDataGrid',
      from: '@ghostvue/vue',
      sideEffects: stylesheets('table', 'data-grid'),
    })
    expect(resolve('GhostPortal')).toEqual({
      name: 'GhostPortal',
      from: '@ghostvue/vue',
    })
  })

  it('loads a recipe for the surface and only the base without one', () => {
    expect(resolve('GhostTooltipProvider')?.sideEffects).toEqual(stylesheets())
    expect(resolve('GhostInteractiveSurface')?.sideEffects).toEqual(
      stylesheets('interactive-surface'),
    )
  })

  it('leaves the stylesheets to the application with css: false', () => {
    const { resolve } = GhostVueThemesResolver({ css: false })
    expect(resolve('GhostDatePicker')).toEqual({
      name: 'GhostDatePicker',
      from: '@ghostvue/themes/components',
    })
    expect(resolve('GhostDataGrid')).toEqual({
      name: 'GhostDataGrid',
      from: '@ghostvue/vue',
    })
  })

  it.each([
    'GhostTypo',
    'ghost-button',
    'RouterLink',
    'useGhostButton',
    'constructor',
    'toString',
  ])('leaves %s to other resolvers', (name) => {
    expect(resolve(name)).toBeUndefined()
  })

  it('resolves every component to an export that exists', () => {
    const names = componentsOf(headless)
    expect(names.length).toBeGreaterThan(200)
    const themedNames = new Set(componentsOf(themed))
    for (const name of [...names, ...themedNames]) {
      expect(resolve(name)?.from, name).toBe(
        themedNames.has(name) ? '@ghostvue/themes/components' : '@ghostvue/vue',
      )
    }
  })

  it('rejects options it does not know', () => {
    expect(() =>
      GhostVueThemesResolver({ prefix: 'G' } as GhostVueThemesResolverOptions),
    ).toThrow('does not know the option "prefix". Valid options: css.')
    expect(() =>
      GhostVueThemesResolver({
        css: 'calm',
      } as unknown as GhostVueThemesResolverOptions),
    ).toThrow('needs a boolean for "css"')
  })
})
