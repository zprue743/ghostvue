import type { ComponentResolver } from 'unplugin-vue-components'
import { describe, expect, it } from 'vitest'

import {
  createRecipeLayers,
  layerBase,
  layerDefault,
} from '../../packages/themes/scripts/lib/recipe-layers.js'
import { GhostVueThemesResolver } from '../../packages/themes/src/resolver'
import {
  buildComponentStylesheets,
  syncThemeResolver,
  type ComponentStylesheetSource,
} from '../../scripts/lib/theme-resolver.js'

const specifier = (slug: string) => `@ghostvue/themes/recipes/${slug}.css`
const recipe = (
  slug: string,
  requires: { slug: string; when?: string }[] = [],
) => ({
  specifier: specifier(slug),
  family: slug,
  includedInDefault: true,
  scope: 'self' as const,
  requires: [
    { specifier: '@ghostvue/themes/base.css' },
    ...requires.map(({ slug: needed, ...when }) => ({
      specifier: specifier(needed),
      ...when,
    })),
  ],
})

const recipes = [
  recipe('button'),
  recipe('link', [{ slug: 'button', when: 'appearance="button"' }]),
  // As the records have it: the condition of the link is not repeated here.
  recipe('scroll-spy', [{ slug: 'link' }]),
]

const build = (overrides: Partial<ComponentStylesheetSource> = {}) =>
  buildComponentStylesheets({
    coverage: [
      { name: 'GhostButton', slug: 'button', category: 'wrapped' },
      { name: 'GhostScrollSpyItem', slug: 'scroll-spy', category: 'wrapped' },
    ],
    recipes,
    withoutRecipe: new Set(),
    ...overrides,
  })

describe('stylesheets of each component', () => {
  it('come from an object that the plugin accepts', () => {
    const resolver: ComponentResolver = GhostVueThemesResolver()
    expect(resolver).toMatchObject({ type: 'component' })
  })

  it('match the generated modules', async () => {
    const { violations } = await syncThemeResolver({
      repositoryRoot: process.cwd(),
      write: false,
    })
    expect(violations).toEqual([])
  })

  it('include what a required recipe can require', () => {
    expect(build()).toEqual({
      themed: {
        GhostButton: ['button'],
        GhostScrollSpyItem: ['button', 'link', 'scroll-spy'],
      },
      headless: {},
      violations: [],
    })
  })

  it('prefer the recipe with the name of the component', () => {
    const { themed } = build({
      coverage: [{ name: 'GhostLink', slug: 'button', category: 'wrapped' }],
    })
    expect(themed).toEqual({ GhostLink: ['button', 'link'] })
  })

  it('prefer the piece of a recipe that is made for the component', () => {
    const { headless } = build({
      coverage: [
        { name: 'GhostGrid', slug: 'grid', category: 'recipe-only' },
        { name: 'GhostGridLines', slug: 'grid', category: 'recipe-only' },
      ],
      recipes: [
        ...recipes,
        recipe('grid'),
        {
          ...recipe('grid-rows', [{ slug: 'button' }]),
          partOf: specifier('grid'),
          components: ['GhostGridLines'],
        },
      ],
    })
    expect(headless).toEqual({
      GhostGrid: ['grid'],
      GhostGridLines: ['button', 'grid-rows'],
    })
  })

  it('need a recipe or a reason for a themed component', () => {
    const coverage = [
      { name: 'GhostForm', slug: 'form', category: 'shared' as const },
    ]
    expect(build({ coverage }).violations).toEqual([
      expect.stringContaining('GhostForm is themed and has no recipe.'),
    ])
    expect(
      build({ coverage, withoutRecipe: new Set(['form']) }).violations,
    ).toEqual([])
    expect(build({ withoutRecipe: new Set(['button']) }).violations).toEqual([
      expect.stringContaining('themes.noRecipeReason of button is set'),
    ])
  })
})

describe('layers of the published recipes', () => {
  const css = '@layer ghostvue-theme {\n  a {}\n}\n'
  const layerOf = (text: string) => /@layer (\S+) \{/u.exec(text)?.[1]
  const layerRecipe = createRecipeLayers(recipes)

  it('rise with what a recipe requires', () => {
    expect(layerOf(layerBase(css))).toBe('ghostvue-theme.base')
    expect(layerOf(layerRecipe('button', css))).toBe('ghostvue-theme.part')
    expect(layerOf(layerRecipe('link', css))).toBe('ghostvue-theme.compound')
    // Nothing requires it: rules outside a nested layer win.
    expect(layerRecipe('scroll-spy', css)).toBe(css)
  })

  it('have one order in every file', () => {
    const order =
      '@layer ghostvue-theme.shared, ghostvue-theme.palette, ghostvue-theme.base, ghostvue-theme.part, ghostvue-theme.compound;\n'
    for (const text of [layerBase(css), layerRecipe('button', css)])
      expect(text.startsWith(order)).toBe(true)
  })

  it('put default.css above every other layer, and below an opt-in recipe', () => {
    expect(layerOf(layerDefault(css))).toBe('ghostvue-theme.default')
    const [order = ''] = layerDefault(css).split('\n')
    // The other files name the same order without it, so it comes last.
    expect(order).toBe(
      `${layerBase(css).split(';')[0] ?? ''}, ghostvue-theme.default;`,
    )
  })

  it('put an opt-in recipe that another one requires above default.css', () => {
    const layer = createRecipeLayers([
      ...recipes,
      // However long the chain below it is.
      {
        ...recipe('grid-base', [{ slug: 'scroll-spy' }]),
        includedInDefault: false,
      },
      {
        ...recipe('grid-rows', [{ slug: 'grid-base' }]),
        includedInDefault: false,
      },
    ])
    expect(layerOf(layer('grid-base', css))).toBe('ghostvue-theme.opt-in')
    expect(layer('grid-rows', css)).toBe(css)
    const [order = ''] = layer('grid-base', css).split('\n')
    expect(order).toBe(
      layerDefault(css)
        .split('\n')[0]
        ?.replace(';', ', ghostvue-theme.opt-in;'),
    )
  })

  it('put a recipe under the ones that build on a piece of it', () => {
    const layer = createRecipeLayers([
      ...recipes,
      { ...recipe('grid-all', []), includedInDefault: false },
      {
        ...recipe('grid-base', []),
        includedInDefault: false,
        partOf: specifier('grid-all'),
      },
      {
        ...recipe('grid-rows', [{ slug: 'grid-base' }]),
        includedInDefault: false,
      },
    ])
    // It has the rules of the piece too, and would win with them over the rows.
    expect(layerOf(layer('grid-all', css))).toBe('ghostvue-theme.opt-in')
    expect(layer('grid-rows', css)).toBe(css)
  })

  it('leave out a block marked as direct, which has to win over a palette', () => {
    const direct = '@layer ghostvue-theme /* direct */ {\n  b {}\n}\n'
    for (const text of [layerBase(css + direct), layerDefault(css + direct)])
      expect(text.endsWith(`}\n${direct}`)).toBe(true)
  })

  it('fail for a longer chain and for a recipe outside the theme layer', () => {
    const layer = createRecipeLayers([
      ...recipes,
      recipe('page', [{ slug: 'scroll-spy' }]),
      recipe('site', [{ slug: 'page' }]),
    ])
    expect(() => layer('page', css)).toThrow('needs another layer')
    expect(() => layerRecipe('button', 'a {}')).toThrow('has no')
  })
})
