/** @vitest-environment node */

/**
 * Runs the review report on a small library in a temporary git repository, so
 * the tested version and the changes after it are real commits.
 */

import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { loadRepositoryManifests } from '../../scripts/lib/accessibility-verification.js'
import {
  createComponentFileReader,
  formatReviewChangesReport,
  readReviewChanges,
} from '../../scripts/lib/review-changes.js'
import type { FamilyMember } from '../../scripts/lib/review-changes.js'

const repositoryRoot = fileURLToPath(new URL('../../', import.meta.url))
const VUE = 'packages/vue/src'
const THEMES = 'packages/themes/src'

let root = ''

function git(...args: string[]): string {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim()
}

function write(files: Record<string, string>): void {
  for (const [path, content] of Object.entries(files)) {
    const file = join(root, path)
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, content)
  }
}

function commit(files: Record<string, string>): string {
  write(files)
  git('add', '.')
  git('commit', '--quiet', '--message', 'change')
  return git('rev-parse', 'HEAD')
}

const keyboard = { browser: 'Firefox 140', platform: 'Windows 11' }
const nvda = { ...keyboard, assistiveTechnology: 'NVDA 2026.1' }

interface Tested {
  revision: string
  date?: string
  environment?: typeof keyboard & { assistiveTechnology?: string }
}

/** Writes one manifest, with an evidence entry for each test. */
function review(
  name: string,
  tests: readonly Tested[] = [],
  member = `Ghost${name}`,
  packageDirectory: 'vue' | 'themes' = 'vue',
): void {
  const record = (screenReader: boolean) => {
    const evidence = tests
      .map(({ environment = keyboard, date = '2027-01-10', revision }) => ({
        component: member,
        package: `@ghostvue/${packageDirectory}`,
        revision,
        date,
        reviewer: 'tester',
        environment,
        reference: 'docs/contributing/reviews/2027-01-10-first.md',
        summary: 'Followed every step.',
      }))
      .filter(
        ({ environment }) =>
          'assistiveTechnology' in environment === screenReader,
      )
    return { status: evidence.length ? 'passed' : 'not-reviewed', evidence }
  }
  const slug = member.replace('Ghost', '').toLowerCase()
  write({
    [`packages/${packageDirectory}/manifests/ghost-${slug}.manifest.json`]:
      JSON.stringify({
        name: member,
        package: `@ghostvue/${packageDirectory}`,
        relations: { family: name.toLowerCase(), root: `Ghost${name}` },
        accessibility: {
          verification: {
            manual: record(false),
            assistiveTechnology: record(true),
          },
        },
      }),
  })
}

const sfc = (script: string) =>
  `<script setup lang="ts">\n${script}\n</script>\n<template><div /></template>\n`

const library = {
  [`${VUE}/index.ts`]: "export * from './.registries/public-api.generated'\n",
  [`${VUE}/.registries/public-api.generated.ts`]: [
    "export { default as GhostTabs } from '../GhostTabs.vue'",
    "export { default as GhostTabsList } from '../GhostTabsList.vue'",
    "export { default as GhostCard } from '../GhostCard.vue'",
    "export { default as GhostMenu } from '../GhostMenu.vue'",
    '',
  ].join('\n'),
  [`${VUE}/GhostTabs.vue`]: sfc(
    "import type { Shape } from './types'\nimport { focus } from './use-focus'\nfocus({} as Shape)",
  ),
  [`${VUE}/GhostTabsList.vue`]: sfc('const list = 1'),
  [`${VUE}/GhostCard.vue`]: sfc("import { warn } from './dev-codes'\nwarn()"),
  [`${VUE}/GhostMenu.vue`]: sfc(
    "import { focus } from './use-focus'\nimport { rows } from '@ghostvue/core/rows'\nfocus(rows)",
  ),
  [`${VUE}/use-focus.ts`]:
    "import { step } from './step'\nexport const focus = step\n",
  [`${VUE}/step.ts`]: 'export const step = (value: unknown) => value\n',
  [`${VUE}/types.ts`]: 'export interface Shape { size: number }\n',
  [`${VUE}/dev-codes.ts`]: 'export const warn = () => undefined\n',
  'packages/core/src/rows.ts':
    "export { rows } from './rows-model.js'\nexport { other } from './other.js'\n",
  'packages/core/src/rows-model.ts': 'export const rows = 1\n',
  'packages/core/src/other.ts': 'export const other = 1\n',
  [`${THEMES}/index.ts`]:
    "import './default.css'\nexport * from './components'\n",
  [`${THEMES}/components.ts`]: "export { GhostCard } from './ghost-card'\n",
  [`${THEMES}/ghost-card.ts`]:
    "import { GhostCard as Unstyled } from '@ghostvue/vue'\nexport const GhostCard = Unstyled\n",
  [`${THEMES}/default.css`]: '',
  [`${THEMES}/base.css`]: '',
  [`${THEMES}/ghost-card.css`]: '',
  [`${THEMES}/ghost-tabs.css`]: '',
  'packages/themes/package.json': '{ "exports": {} }',
  'packages/vue/registry/primitives.registry.json': JSON.stringify({
    themesCssImports: ['ghost-card.css', 'ghost-tabs.css'],
    themesOptInCssRecipes: [],
    themesCssVariants: {},
    themesCssRequires: { 'ghost-tabs.css': [{ recipe: 'ghost-card.css' }] },
  }),
}

async function component(name: string) {
  const report = await readReviewChanges(root)
  const entry = report.components.find((each) => each.component === name)
  if (!entry) throw new Error(`${name} is not in the report`)
  return entry
}

async function changedFiles(name: string) {
  return (await component(name)).reviews.map(({ files }) => files)
}

let base = ''

beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), 'ghostvue-reviews-'))
  git('init', '--quiet')
  git('config', 'user.name', 'test')
  git('config', 'user.email', 'test@example.com')
  git('config', 'commit.gpgsign', 'false')
  for (const name of ['Tabs', 'Card', 'Menu']) review(name)
  review('Tabs', [], 'GhostTabsList')
  base = commit(library)
  git('tag', 'v0.11.0')
})

afterAll(() => {
  rmSync(root, { recursive: true, force: true })
})

beforeEach(() => {
  git('reset', '--quiet', '--hard', base)
  git('clean', '--quiet', '-d', '--force')
  for (const name of ['Tabs', 'Card', 'Menu'])
    review(name, [{ revision: '0.11.0' }])
  review('Tabs', [], 'GhostTabsList')
})

describe('reviews:changed', () => {
  it('tells changed, unchanged and never reviewed components apart', async () => {
    review('Menu')
    commit({ [`${VUE}/GhostTabs.vue`]: sfc('const changed = 1') })

    expect(await component('GhostTabs')).toMatchObject({
      state: 'changed',
      reviews: [{ pairing: 'Keyboard', files: [`${VUE}/GhostTabs.vue`] }],
    })
    expect(await component('GhostCard')).toMatchObject({
      state: 'unchanged',
      reviews: [{ files: [] }],
    })
    expect(await component('GhostMenu')).toEqual({
      component: 'GhostMenu',
      state: 'not-reviewed',
      reviews: [],
    })
  })

  it('counts a part as its root', async () => {
    commit({ [`${VUE}/GhostTabsList.vue`]: sfc('const list = 2') })
    expect(await changedFiles('GhostTabs')).toEqual([
      [`${VUE}/GhostTabsList.vue`],
    ])
  })

  it('finds every component that loads a shared module, also through another module', async () => {
    commit({ [`${VUE}/step.ts`]: 'export const step = () => 2\n' })
    expect(await changedFiles('GhostTabs')).toEqual([[`${VUE}/step.ts`]])
    expect(await changedFiles('GhostMenu')).toEqual([[`${VUE}/step.ts`]])
    expect(await changedFiles('GhostCard')).toEqual([[]])
  })

  it('follows only the imported names through a package entry point', async () => {
    commit({
      'packages/core/src/rows-model.ts': 'export const rows = 2\n',
      'packages/core/src/other.ts': 'export const other = 2\n',
    })
    expect(await changedFiles('GhostMenu')).toEqual([
      ['packages/core/src/rows-model.ts'],
    ])
  })

  it('finds a changed themed wrapper, stylesheet and required stylesheet', async () => {
    commit({
      [`${THEMES}/ghost-card.css`]: 'a {}',
      [`${THEMES}/ghost-card.ts`]: `${library[`${THEMES}/ghost-card.ts`]}// x\n`,
    })
    expect(await changedFiles('GhostCard')).toEqual([
      [`${THEMES}/ghost-card.css`, `${THEMES}/ghost-card.ts`],
    ])
    expect(await changedFiles('GhostTabs')).toEqual([
      [`${THEMES}/ghost-card.css`],
    ])
  })

  it('counts the types that Vue compiles into props', async () => {
    commit({
      [`${VUE}/GhostCard.vue`]: sfc(
        "import type { Shape } from './types'\ndefineProps<Shape>()",
      ),
    })
    const revision = git('rev-parse', 'HEAD')
    for (const name of ['Tabs', 'Card']) review(name, [{ revision }])
    commit({ [`${VUE}/types.ts`]: 'export interface Shape { size: string }\n' })
    expect(await changedFiles('GhostCard')).toEqual([[`${VUE}/types.ts`]])
    expect(await changedFiles('GhostTabs')).toEqual([[]])
  })

  it('counts a module that exports something else under the same name', async () => {
    commit({
      'packages/core/src/rows.ts':
        "export { other as rows } from './other.js'\n",
    })
    expect(await changedFiles('GhostMenu')).toEqual([
      ['packages/core/src/rows.ts'],
    ])
  })

  it('keeps the review of a part next to a later one of the root', async () => {
    const later = commit({
      [`${VUE}/GhostTabsList.vue`]: sfc('const list = 2'),
    })
    review('Tabs', [{ revision: later, date: '2027-02-01' }])
    review('Tabs', [{ revision: '0.11.0' }], 'GhostTabsList')
    expect(await component('GhostTabs')).toMatchObject({
      state: 'changed',
      reviews: [
        { pairing: 'Keyboard', files: [] },
        {
          pairing: 'GhostTabsList: Keyboard',
          files: [`${VUE}/GhostTabsList.vue`],
        },
      ],
    })
  })

  it('leaves out types and development warnings, and lists shared styles once', async () => {
    commit({
      [`${VUE}/types.ts`]: 'export interface Shape { size: string }\n',
      [`${VUE}/dev-codes.ts`]: 'export const warn = () => null\n',
      [`${THEMES}/base.css`]: 'a {}',
      [`${THEMES}/generated/tokens.css`]: 'a {}',
      'packages/themes/tokens/semantic.json': '{}',
    })
    const report = await readReviewChanges(root)
    expect(report.components.map(({ state }) => state)).toEqual([
      'unchanged',
      'unchanged',
      'unchanged',
    ])
    expect(report.themeWide).toEqual([
      {
        revision: '0.11.0',
        files: [
          `${THEMES}/base.css`,
          `${THEMES}/generated/tokens.css`,
          'packages/themes/tokens/semantic.json',
        ],
      },
    ])
  })

  it('counts changes that are not committed', async () => {
    write({
      [`${VUE}/GhostCard.vue`]: sfc("import { draft } from './draft'\ndraft()"),
      [`${VUE}/draft.ts`]: 'export const draft = () => 1\n',
    })
    expect(await changedFiles('GhostCard')).toEqual([
      [`${VUE}/GhostCard.vue`, `${VUE}/draft.ts`],
    ])
  })

  it('compares each pairing with the version it was last tested on', async () => {
    const later = commit({ [`${VUE}/GhostCard.vue`]: sfc('const card = 2') })
    review('Card', [
      { revision: later, date: '2027-02-01' },
      { revision: '0.11.0', date: '2027-01-10' },
      { revision: '0.11.0', environment: nvda },
    ])
    const { state, reviews } = await component('GhostCard')
    expect(state).toBe('changed')
    expect(
      reviews.map(({ pairing, revision, files }) => [pairing, revision, files]),
    ).toEqual([
      ['Keyboard', later, []],
      [
        'NVDA 2026.1 + Firefox 140 (Windows 11)',
        '0.11.0',
        [`${VUE}/GhostCard.vue`],
      ],
    ])

    // A newer NVDA is the same pairing, so its result replaces the older one.
    review('Card', [
      { revision: '0.11.0', environment: nvda },
      {
        revision: later,
        date: '2027-02-01',
        environment: { ...nvda, assistiveTechnology: 'NVDA 2026.2' },
      },
    ])
    expect(await changedFiles('GhostCard')).toEqual([[]])
  })

  it('reads evidence from the themed manifest too', async () => {
    review('Card')
    review('Card', [{ revision: '0.11.0' }], 'GhostCard', 'themes')
    commit({ [`${VUE}/GhostCard.vue`]: sfc('const card = 2') })
    expect((await component('GhostCard')).state).toBe('changed')
  })

  it('says so when the tested version is not in the checkout', async () => {
    review('Card', [{ revision: '9.9.9' }])
    expect(await component('GhostCard')).toMatchObject({
      state: 'unknown',
      reviews: [{ files: null }],
    })
    expect(formatReviewChangesReport(await readReviewChanges(root))).toContain(
      'GhostCard: 9.9.9',
    )
  })

  it('prints the changed components with their files', async () => {
    review('Menu')
    commit({ [`${VUE}/GhostTabs.vue`]: sfc('const changed = 1') })
    expect(formatReviewChangesReport(await readReviewChanges(root)))
      .toMatchInlineSnapshot(`
      "Changed since the review:
        GhostTabs
          0.11.0: Keyboard
            packages/vue/src/GhostTabs.vue

      Not changed since the review:
        GhostCard

      3 components: 1 changed since the review, 1 not changed, 0 cannot be compared, 1 never reviewed.
      A listed file may have changed in a way nobody can notice: read its diff before testing again.
      "
    `)
  })
})

describe('files of the real components', () => {
  it('finds the source of every component and does not tie them all together', async () => {
    const filesOf = await createComponentFileReader(repositoryRoot)
    const families = new Map<string, FamilyMember[]>()
    for (const { manifest } of await loadRepositoryManifests(repositoryRoot)) {
      const member = manifest as unknown as FamilyMember
      const name = member.relations?.root ?? member.name
      families.set(name, [...(families.get(name) ?? []), member])
    }
    const files = new Map(
      [...families].map(([name, family]) => [name, filesOf(name, family)]),
    )
    for (const [name, found] of files) {
      expect(found, name).toContain(`${VUE}/${name}.vue`)
      // An entry point that is followed as a whole brings in every component.
      expect(found.size, name).toBeLessThan(files.size * 2)
    }
    expect(files.get('GhostMenubar')).toContain(
      `${THEMES}/ghost-menubar-trigger.ts`,
    )
    expect(files.get('GhostMenubar')).toContain(`${VUE}/use-roving-focus.ts`)
    expect(files.get('GhostDatePicker')).toContain(
      `${THEMES}/ghost-calendar.css`,
    )
    // Vue compiles these types into props, and apps nest submenus in menus.
    expect(files.get('GhostSeparator')).toContain(`${VUE}/ghost-separator.ts`)
    expect(files.get('GhostDropdownMenu')).toContain(
      `${VUE}/GhostSubmenuContent.vue`,
    )
    expect(files.get('GhostSubmenu')).toContain(
      `${THEMES}/ghost-dropdown-menu.css`,
    )
    expect(files.get('GhostSelect')).not.toContain(`${VUE}/GhostCalendar.vue`)
  }, 30_000)
})
