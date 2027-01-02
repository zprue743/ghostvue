import {
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

import { defineComponent, h, type Component, type VNode } from 'vue'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import {
  GhostHoverCard,
  GhostHoverCardContent,
  GhostTooltip,
  GhostTooltipContent,
  GhostTour,
} from '../../packages/themes/src/index'
import {
  defineQueryFields,
  GhostBoard,
  GhostCitation,
  GhostMention,
  GhostMentionContent,
  GhostMentionInput,
  GhostQueryBuilder,
  GhostScheduler,
  parseZonedDateTime,
  useGhostSchedulerRows,
  type BoardExposed,
} from '../../packages/vue/src/index'
import {
  buildRecipeRecords,
  checkPublishedStylesheets,
  readThemeStylesheets,
  type RecipeSource,
} from '../../scripts/lib/theme-stylesheets.js'
import { stubObjectUrls } from '../support/object-urls'
import { observeStyles, readRecipeFiles } from '../support/recipe-styles'

const root = process.cwd()

/** Family of each component, from the headless manifests. */
async function readFamilies(): Promise<Map<string, string>> {
  const directory = join(root, 'packages/vue/manifests')
  return new Map(
    await Promise.all(
      (await readdir(directory)).map(async (file) => {
        const { name, relations } = JSON.parse(
          await readFile(join(directory, file), 'utf8'),
        ) as { name: string; relations?: { family: string } }
        // A new component has none before its specification is approved.
        const slug = file.replace(/^ghost-|\.manifest\.json$/gu, '')
        return [name, relations?.family ?? slug] as const
      }),
    ),
  )
}

const recipe = (slug: string) => `@ghostvue/themes/recipes/${slug}.css`

/** Recipes named after their family, all in `default.css` unless opted out. */
function source(overrides: Partial<RecipeSource> = {}): RecipeSource {
  return {
    inDefault: ['ghost-link.css', 'ghost-calendar.css', 'ghost-button.css'],
    optIn: [],
    requires: {},
    families: new Map(
      ['link', 'calendar', 'button', 'grid'].map((slug) => [slug, slug]),
    ),
    ...overrides,
  }
}

describe('recipe records', () => {
  it('put what a recipe requires before it and keep the other order', () => {
    const { recipes, violations } = buildRecipeRecords(
      source({
        requires: {
          'ghost-link.css': [
            { recipe: 'ghost-button.css', when: 'appearance="button"' },
          ],
        },
      }),
    )

    expect(violations).toEqual([])
    expect(recipes).toEqual([
      {
        specifier: recipe('button'),
        family: 'button',
        includedInDefault: true,
        scope: 'self',
        requires: [{ specifier: '@ghostvue/themes/base.css' }],
      },
      {
        specifier: recipe('link'),
        family: 'link',
        includedInDefault: true,
        scope: 'self',
        requires: [
          { specifier: '@ghostvue/themes/base.css' },
          { specifier: recipe('button'), when: 'appearance="button"' },
        ],
      },
      expect.objectContaining({ family: 'calendar' }),
    ])
  })

  it('add what a required recipe always requires itself', () => {
    const requiredByGrid = (requires: RecipeSource['requires']) =>
      buildRecipeRecords(source({ optIn: ['ghost-grid.css'], requires }))
        .recipes.at(-1)
        ?.requires.slice(1)

    const grid = [{ recipe: 'ghost-link.css', when: 'linked' }]
    expect(
      requiredByGrid({
        'ghost-link.css': [{ recipe: 'ghost-calendar.css' }],
        'ghost-grid.css': grid,
      }),
    ).toEqual([
      { specifier: recipe('calendar'), when: 'linked' },
      { specifier: recipe('link'), when: 'linked' },
    ])
    // A condition of the link is about the link's props, not the grid's.
    expect(
      requiredByGrid({
        'ghost-link.css': [{ recipe: 'ghost-calendar.css', when: 'dated' }],
        'ghost-grid.css': grid,
      }),
    ).toEqual([{ specifier: recipe('link'), when: 'linked' }])
  })

  it('mark an opt-in recipe, which needs the theme scope on an ancestor', () => {
    expect(
      buildRecipeRecords(source({ optIn: ['ghost-grid.css'] })).recipes.at(-1),
    ).toMatchObject({ family: 'grid', includedInDefault: false, scope: 'host' })
  })

  it('give a variant the family, the scope and the recipe it restyles', () => {
    const { recipes, violations } = buildRecipeRecords(
      source({
        optIn: ['ghost-link-round.css'],
        requires: { 'ghost-link.css': [{ recipe: 'ghost-button.css' }] },
        variants: { 'ghost-link-round.css': 'ghost-link.css' },
      }),
    )

    expect(violations).toEqual([])
    expect(recipes.at(-1)).toEqual({
      specifier: recipe('link-round'),
      family: 'link',
      includedInDefault: false,
      scope: 'self',
      requires: [
        { specifier: '@ghostvue/themes/base.css' },
        { specifier: recipe('button') },
        { specifier: recipe('link') },
      ],
    })
  })

  it('give a piece the family of the whole recipe, and its components', () => {
    const { recipes, violations } = buildRecipeRecords(
      source({
        optIn: ['ghost-grid.css', 'ghost-grid-rows.css'],
        requires: { 'ghost-grid-rows.css': [{ recipe: 'ghost-button.css' }] },
        parts: {
          'ghost-grid-rows.css': {
            of: 'ghost-grid.css',
            components: ['GhostGridRows'],
          },
        },
      }),
    )

    expect(violations).toEqual([])
    expect(recipes.at(-1)).toEqual({
      specifier: recipe('grid-rows'),
      family: 'grid',
      includedInDefault: false,
      scope: 'host',
      partOf: recipe('grid'),
      components: ['GhostGridRows'],
      requires: [
        { specifier: '@ghostvue/themes/base.css' },
        { specifier: recipe('button') },
      ],
    })
  })

  it('give a bundle the family and the needs of the recipes it contains', () => {
    const { recipes, violations } = buildRecipeRecords(
      source({
        optIn: ['ghost-grid.css', 'ghost-grid-all.css'],
        requires: { 'ghost-grid.css': [{ recipe: 'ghost-button.css' }] },
        bundles: { 'ghost-grid-all.css': ['ghost-grid.css'] },
      }),
    )

    expect(violations).toEqual([])
    expect(recipes.at(-1)).toEqual({
      specifier: recipe('grid-all'),
      family: 'grid',
      includedInDefault: false,
      scope: 'host',
      requires: [
        { specifier: '@ghostvue/themes/base.css' },
        { specifier: recipe('button') },
      ],
    })
  })

  it.each<[string, Partial<RecipeSource>, string]>([
    [
      'a piece of a recipe that is not opt-in',
      {
        optIn: ['ghost-link-round.css'],
        parts: {
          'ghost-link-round.css': { of: 'ghost-link.css', components: [] },
        },
      },
      'themesCssRequires: ghost-link.css is in parts, but is not an opt-in recipe.',
    ],
    [
      'a bundle before the recipes it contains',
      {
        optIn: ['ghost-grid-all.css', 'ghost-grid.css'],
        bundles: { 'ghost-grid-all.css': ['ghost-grid.css'] },
      },
      'themesCssRequires: ghost-grid-all.css has to be an opt-in recipe, after the opt-in recipes it contains.',
    ],
    [
      'a variant that default.css already has',
      { variants: { 'ghost-link.css': 'ghost-button.css' } },
      'themesCssRequires: ghost-link.css is a variant, but not an opt-in recipe.',
    ],
    [
      'a variant of a recipe that does not exist',
      {
        optIn: ['ghost-link-round.css'],
        variants: { 'ghost-link-round.css': 'ghost-gone.css' },
      },
      'themesCssRequires: ghost-link-round.css requires ghost-gone.css, which is not a recipe.',
    ],
    [
      'a recipe that does not exist',
      { requires: { 'ghost-link.css': [{ recipe: 'ghost-gone.css' }] } },
      'themesCssRequires: ghost-link.css requires ghost-gone.css, which is not a recipe.',
    ],
    [
      'needs of a recipe that does not exist',
      { requires: { 'ghost-gone.css': [] } },
      'themesCssRequires: ghost-gone.css is not a recipe.',
    ],
    [
      'recipes that need each other',
      {
        requires: {
          'ghost-link.css': [{ recipe: 'ghost-button.css' }],
          'ghost-button.css': [{ recipe: 'ghost-link.css' }],
        },
      },
      'themesCssRequires: ghost-link.css requires itself.',
    ],
    [
      'an opt-in recipe that default.css would miss',
      {
        optIn: ['ghost-grid.css'],
        requires: { 'ghost-link.css': [{ recipe: 'ghost-grid.css' }] },
      },
      'themesCssRequires: ghost-link.css is in default.css, and ghost-grid.css is not.',
    ],
  ])('reject %s', (_title, overrides, violation) => {
    expect(buildRecipeRecords(source(overrides)).violations).toContain(
      violation,
    )
  })
})

describe('stylesheets of @ghostvue/themes', () => {
  it('list the palettes, the default one first', async () => {
    expect((await readThemeStylesheets(root)).palettes).toEqual([
      '@ghostvue/themes/tokens.css',
      '@ghostvue/themes/calm.css',
      '@ghostvue/themes/vibrant.css',
      '@ghostvue/themes/mono.css',
    ])
  })

  it('record order, conditions and scope', async () => {
    const { recipes, violations } = await readThemeStylesheets(root)
    expect(violations).toEqual([])
    const requiredBy = (slug: string) =>
      recipes
        .find(({ specifier }) => specifier === recipe(slug))
        ?.requires.map(({ specifier, when }) => [
          specifier.replace(/^.*\/|\.css$/gu, ''),
          ...(when === undefined ? [] : [when]),
        ])

    expect(requiredBy('date-picker')).toContainEqual(['calendar'])
    expect(requiredBy('navigation-shell')).toEqual([['base'], ['drawer']])
    expect(requiredBy('link')).toEqual([
      ['base'],
      ['button', 'appearance="button"'],
    ])
    expect(requiredBy('data-grid')).toEqual([['base'], ['table']])
    expect(requiredBy('scheduler')).toContainEqual(['field'])
    expect(requiredBy('progress-ring')).toEqual([['base'], ['progress']])
    expect(
      recipes
        .filter(({ scope, partOf }) => scope === 'host' && !partOf)
        .map(({ family }) => family),
    ).toEqual([
      'bar-chart',
      'board',
      'bullet-chart',
      'combo-chart',
      'data-grid',
      'gantt',
      // `gantt-all.css`
      'gantt',
      'heatmap',
      'line-chart',
      'pie-chart',
      'query-builder',
      'scatter-chart',
      'scheduler',
      // `scheduler-rows.css`
      'scheduler',
      'sparkline',
    ])

    const order = recipes.map(({ specifier }) => specifier)
    for (const { specifier, requires } of recipes) {
      const [base, ...others] = requires
      expect(base?.specifier).toBe('@ghostvue/themes/base.css')
      for (const other of others) {
        expect(order.indexOf(other.specifier), specifier).toBeGreaterThan(-1)
        expect(order.indexOf(other.specifier), specifier).toBeLessThan(
          order.indexOf(specifier),
        )
      }
    }
  })

  it('name a new component after itself until it has a specification', async () => {
    const root = await mkdtemp(join(tmpdir(), 'ghostvue-theme-stylesheets-'))
    const files = {
      'packages/themes/package.json': { exports: {} },
      'packages/vue/registry/primitives.registry.json': {
        themesCssImports: ['ghost-probe.css', 'ghost-gone.css'],
        themesOptInCssRecipes: [],
        themesCssRequires: {},
      },
      'packages/vue/manifests/ghost-probe.manifest.json': {
        name: 'GhostProbe',
      },
    }
    try {
      for (const [file, content] of Object.entries(files)) {
        await mkdir(dirname(join(root, file)), { recursive: true })
        await writeFile(join(root, file), JSON.stringify(content))
      }
      const { recipes, violations } = await readThemeStylesheets(root)
      expect(recipes).toMatchObject([
        { specifier: recipe('probe'), family: 'probe' },
      ])
      expect(violations).toEqual([
        expect.stringContaining('ghost-gone.css has no component manifest'),
      ])
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  })

  it('are in the import guide', async () => {
    const guide = await readFile(join(root, 'docs/themes/default.md'), 'utf8')
    const documented = Object.fromEntries(
      [...guide.matchAll(/^ {2}\| `(\S+)\.css` +\| (.+?) +\|$/gmu)].map(
        ([, slug = '', needs = '']) => [
          slug,
          [...needs.matchAll(/`([a-z-]+)\.css`/gu)].map(([, need]) => need),
        ],
      ),
    )
    const slugOf = (specifier: string) =>
      specifier.replace(/^.*\/|\.css$/gu, '')
    const { recipes } = await readThemeStylesheets(root)
    const recorded = Object.fromEntries(
      recipes
        .filter(({ requires }) => requires.length > 1)
        .map(({ specifier, requires }) => [
          slugOf(specifier),
          requires.slice(1).map((required) => slugOf(required.specifier)),
        ]),
    )
    const sorted = (map: Record<string, (string | undefined)[]>) =>
      Object.fromEntries(
        Object.entries(map).map(([slug, needs]) => [slug, needs.sort()]),
      )
    expect(sorted(documented)).toEqual(sorted(recorded))
  })

  it('exist in the built package, and none is left out', async () => {
    const dist = await mkdtemp(join(tmpdir(), 'ghostvue-theme-stylesheets-'))
    try {
      await mkdir(join(dist, 'recipes'))
      const { recipes } = buildRecipeRecords(source())
      const published = { palettes: ['@ghostvue/themes/tokens.css'], recipes }
      const files = ['tokens', 'base', 'recipes/link', 'recipes/calendar']
      for (const file of [...files, 'recipes/new', 'recipes/prose'])
        await writeFile(join(dist, `${file}.css`), '')

      expect(await checkPublishedStylesheets(dist, published)).toEqual([
        '@ghostvue/themes/recipes/button.css is recorded but not published.',
        '@ghostvue/themes/recipes/new.css is published but not recorded.',
      ])
    } finally {
      await rm(dist, { recursive: true, force: true })
    }
  })
})

/*
 * What an app has to load is measured, not trusted: every example is mounted
 * and every stylesheet is matched against the elements each component renders.
 */
const chicago = (value: string) =>
  parseZonedDateTime(`${value}[America/Chicago]`)

const queryFields = defineQueryFields([
  { id: 'due', label: 'Due', type: 'date' },
  { id: 'estimate', label: 'Estimate', type: 'number' },
] as const)

/** What no example shows without typing or waiting. */
const mounts: Record<string, Component> = {
  'board with a notice': () =>
    h(GhostBoard, {
      'aria-label': 'Tasks',
      columns: [
        { id: 'todo', title: 'To do' },
        { id: 'done', title: 'Done' },
      ],
      cards: [{ id: 'login', columnId: 'todo', title: 'Fix login' }],
      requestMove: () => ({ status: 'accepted' as const }),
      onVnodeMounted: ({ component }: VNode) => {
        const board = component?.exposed as BoardExposed
        board.openMove('login', {
          toColumnId: 'done',
          placement: { kind: 'end' },
        })
      },
      describeMove: () => ({
        tone: 'info' as const,
        message: 'This column is almost full.',
      }),
    }),
  'citation preview': () =>
    h(GhostCitation, {
      index: 1,
      href: 'https://example.com',
      title: 'Report',
      onVnodeMounted: ({ component }: VNode) => {
        // The hover card opens after a delay.
        component?.subTree.component?.emit('update:open', true)
      },
    }),
  'hover card content': () =>
    h(GhostHoverCard, { defaultOpen: true }, () => h(GhostHoverCardContent)),
  'mention list': () =>
    h(
      GhostMention,
      {
        onVnodeMounted: () => {
          const field = document.querySelector('textarea')
          field?.focus()
          field?.setRangeText('@', 0, 0, 'end')
          field?.dispatchEvent(new InputEvent('input', { bubbles: true }))
        },
      },
      () => [h(GhostMentionInput), h(GhostMentionContent)],
    ),
  'query for a date and a number': () =>
    h(GhostQueryBuilder, {
      'aria-label': 'Query',
      fields: queryFields,
      defaultExpression: {
        version: 1,
        root: {
          kind: 'group',
          id: 'root',
          combinator: 'and',
          not: false,
          children: [
            { kind: 'rule', id: '1', field: 'due', operator: 'before' },
            { kind: 'rule', id: '2', field: 'estimate', operator: 'equals' },
          ],
        },
      },
    }),
  'scheduler at a time that occurs twice': () =>
    h(GhostScheduler, {
      'aria-label': 'Week',
      events: [
        {
          id: 'backup',
          title: 'Backup',
          start: chicago('2027-11-07T01:30-05:00'),
          end: chicago('2027-11-07T01:30-06:00'),
          editable: true,
        },
      ],
      timeZone: 'America/Chicago',
      range: {
        start: chicago('2027-11-07T00:00-05:00'),
        end: chicago('2027-11-08T00:00-06:00'),
      },
      requestReschedule: () => ({ status: 'accepted' as const }),
    }),
  // The example arranges the parts itself, and this has them in one component.
  'scheduler with a row for each person': defineComponent(() => {
    const rows = useGhostSchedulerRows()
    return () =>
      h(GhostScheduler, {
        'aria-label': 'Week',
        view: 'rows',
        features: [rows],
        resources: [{ id: 'mara', title: 'Mara' }],
        eventResource: () => 'mara',
        events: [],
        timeZone: 'America/Chicago',
        range: {
          start: chicago('2027-06-07T00:00-05:00'),
          end: chicago('2027-06-08T00:00-05:00'),
        },
      })
  }),
  'tooltip content': () =>
    h(GhostTooltip, { defaultOpen: true }, () => h(GhostTooltipContent)),
  'tour step': () =>
    h(GhostTour, {
      open: true,
      steps: [
        { value: 'search', title: 'Search', description: 'Finds projects.' },
        { value: 'create', title: 'New project', description: 'Adds one.' },
      ],
    }),
}

/**
 * The menus style their separators themselves, and the action bar its toolbar.
 * The recipe named here reaches them too, but adds nothing they need.
 */
const ownStyles: Readonly<Record<string, string>> = {
  'context-menu': 'separator',
  'dropdown-menu': 'separator',
  'floating-action-bar': 'toolbar',
  menubar: 'separator',
}

describe('recorded requirements', () => {
  let observed: Awaited<ReturnType<typeof observeStyles>>

  beforeAll(async () => {
    // jsdom has neither; motion-aware parts and lists use them while mounted.
    vi.stubGlobal('matchMedia', (media: string) => ({
      matches: false,
      media,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }))
    stubObjectUrls()
    HTMLElement.prototype.scrollIntoView = vi.fn()
    observed = await observeStyles(await readRecipeFiles(root), mounts)
    // Mounts every example: 80 to 90 seconds on a busy CI runner.
  }, 240_000)

  afterAll(() => {
    vi.unstubAllGlobals()
  })

  it('match the stylesheets that style what each component renders', async () => {
    const { recipes } = await readThemeStylesheets(root)
    const families = await readFamilies()
    const slugOf = (specifier: string) =>
      specifier.replace(/^.*\/|\.css$/gu, '')
    const recorded = new Map<string, Set<string>>()
    const measured = new Map<string, Set<string>>()
    const add = (map: typeof recorded, family: string, slug: string) => {
      map.set(family, (map.get(family) ?? new Set()).add(slug))
    }

    for (const { specifier, family, requires } of recipes) {
      add(recorded, family, slugOf(specifier))
      for (const required of requires.slice(1))
        add(recorded, family, slugOf(required.specifier))
    }
    for (const [slug, components] of observed) {
      for (const key of components.keys()) {
        const family = families.get(key.slice(key.indexOf(':') + 1))
        // A part without a recipe of its own is styled by the family around it.
        if (family === undefined || !recorded.has(family)) continue
        if (ownStyles[family] === slug) continue
        add(measured, family, slug)
      }
    }

    const sorted = (map: typeof recorded) =>
      Object.fromEntries(
        [...map].sort().map(([family, slugs]) => [family, [...slugs].sort()]),
      )
    expect(sorted(measured)).toEqual(sorted(recorded))
  })
})
