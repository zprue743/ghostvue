/** @vitest-environment node */

import { cp, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import { afterEach, describe, expect, it } from 'vitest'

import { jsonBytes } from './compact.js'
import {
  componentExportsFile,
  themeStylesheetsFile,
} from './component-catalog.js'
import { createComponentTools } from './components.js'
import { type GhostvueStamp } from './contract.js'

const stamp: GhostvueStamp = {
  version: '0.9.0',
  assetBundleId: `sha256:${'c'.repeat(64)}`,
  manifestSchemaId: 'https://ghostvue.dev/schemas/v1/manifest.schema.json',
}

const directories: string[] = []

afterEach(async () => {
  await Promise.all(
    directories
      .splice(0)
      .map((directory) => rm(directory, { recursive: true, force: true })),
  )
})

const vue = '@ghostvue/vue'
const themes = '@ghostvue/themes'
type Package = typeof vue | typeof themes

const sheet = (name: string) => `@ghostvue/themes/${name}.css`
const recipe = (name: string) => sheet(`recipes/${name}`)

interface Fixture {
  /** Component names by family, the root first. */
  readonly families?: Readonly<Record<string, readonly string[]>>
  /** Names `@ghostvue/themes` does not export. */
  readonly headlessOnly?: readonly string[]
  /** Names with a manifest that no package exports. */
  readonly internal?: readonly string[]
  readonly recipes?: readonly object[]
  /** Extra manifest fields by component. */
  readonly fields?: Readonly<Record<string, object>>
}

/** `get_component` over a bundle with only these families. */
async function component({
  families = {
    dialog: ['GhostDialog', 'GhostDialogContent', 'GhostDialogTitle'],
    select: ['GhostSelect', 'GhostSelectOption'],
  },
  headlessOnly = [],
  internal = [],
  recipes = [],
  fields = {},
}: Fixture = {}) {
  const directory = await mkdtemp(join(tmpdir(), 'ghostvue-mcp-families-'))
  directories.push(directory)
  await cp(
    fileURLToPath(new URL('../../core/manifest.schema.json', import.meta.url)),
    join(directory, 'manifest.schema.json'),
  )
  for (const pkg of ['vue', 'themes'])
    await mkdir(join(directory, 'manifests', pkg), { recursive: true })

  const names = Object.values(families)
    .flat()
    .filter((name) => !internal.includes(name))
  for (const [family, [root = '', ...members]] of Object.entries(families)) {
    for (const name of [root, ...members]) {
      const slug = name.replace(/(?<=[a-z])(?=[A-Z])/gu, '-').toLowerCase()
      await writeFile(
        join(directory, `manifests/vue/${slug}.manifest.json`),
        JSON.stringify({
          schemaVersion: '1.3.0',
          source: 'generated',
          name,
          package: vue,
          status: 'beta',
          description: `The ${name}. More.`,
          summary: `The ${name}.`,
          relations: {
            family,
            root,
            ...(name === root && members.length > 0 && { members }),
          },
          props: [],
          models: [],
          events: [],
          slots: [],
          exposed: [],
          styling: { parts: [], states: [], cssProperties: [] },
          accessibility: {
            role: 'dialog',
            apgPattern: 'https://www.w3.org/WAI/ARIA/apg/patterns/',
            keyboard: {},
            requiredAriaAttributes: [],
          },
          examples: [],
          ...fields[name],
        }),
      )
    }
  }
  const themed = names.filter((name) => !headlessOnly.includes(name))
  await writeFile(
    join(directory, componentExportsFile),
    JSON.stringify({
      [vue]: { importPaths: [vue], exports: names },
      [themes]: {
        importPaths: [themes, `${themes}/components`],
        exports: themed,
      },
    }),
  )
  await writeFile(
    join(directory, themeStylesheetsFile),
    JSON.stringify({ palettes: [sheet('tokens'), sheet('calm')], recipes }),
  )

  const tool = createComponentTools(pathToFileURL(`${directory}/`)).find(
    ({ name }) => name === 'get_component',
  )
  const call = async (args: object) => {
    const result = await tool?.call(args, { stamp }, (text) => {
      throw new Error(text)
    })
    if (result === undefined) throw new Error('get_component is missing')
    return result
  }
  return {
    get: async (args: object) => {
      const result = await call(args)
      if (result.isError) throw new Error(JSON.stringify(result.content))
      return result.structuredContent as unknown as Answer
    },
    fail: async (args: object) => {
      const { isError, content } = await call(args)
      expect(isError).toBe(true)
      const [block] = content
      return JSON.parse(block?.type === 'text' ? block.text : '') as {
        code: string
        message: string
        data: { suggestions?: string[] }
      }
    },
  }
}

interface Answer {
  readonly detail: string
  readonly package: Package
  readonly families: readonly {
    readonly family: string
    readonly root: string
    readonly import: string
    readonly styles?: unknown
    readonly components: readonly { readonly name: string }[]
    readonly notExported?: unknown
  }[]
  readonly omitted?: readonly string[]
}

/** Component names per family of an answer. */
const namesIn = ({ families }: Answer) =>
  families.map(({ components }) => components.map(({ name }) => name))

describe('get_component by family', () => {
  it('answers a root with every part and one import to copy', async () => {
    const { get } = await component()

    expect(await get({ name: 'GhostDialog' })).toEqual({
      schemaVersion: '2.0.0',
      ghostvue: stamp,
      detail: 'compact',
      package: vue,
      families: [
        {
          family: 'dialog',
          root: 'GhostDialog',
          import:
            "import { GhostDialog, GhostDialogContent, GhostDialogTitle } from '@ghostvue/vue'",
          components: [
            expect.objectContaining({ name: 'GhostDialog' }),
            expect.objectContaining({ name: 'GhostDialogContent' }),
            expect.objectContaining({ name: 'GhostDialogTitle' }),
          ],
        },
      ],
    })
  })

  it('answers a part alone and names its root', async () => {
    const { get } = await component()
    const answer = await get({ name: 'GhostDialogTitle' })

    expect(namesIn(answer)).toEqual([['GhostDialogTitle']])
    expect(answer.families[0]?.root).toBe('GhostDialog')
  })

  it('answers a root alone with parts: false', async () => {
    const { get } = await component()

    expect(namesIn(await get({ name: 'GhostDialog', parts: false }))).toEqual([
      ['GhostDialog'],
    ])
  })

  it('joins names of one family, in the order asked for families', async () => {
    const { get } = await component()

    expect(
      namesIn(
        await get({
          names: [
            'GhostSelectOption',
            'GhostDialogTitle',
            'GhostSelect',
            'GhostDialogContent',
            'GhostDialogTitle',
          ],
        }),
      ),
    ).toEqual([
      ['GhostSelect', 'GhostSelectOption'],
      ['GhostDialogContent', 'GhostDialogTitle'],
    ])
  })

  it.each(['dialog content', 'dialog-content', 'ghostDialogContent'])(
    'finds a component written as %j',
    async (name) => {
      const { get } = await component()

      expect(namesIn(await get({ name }))).toEqual([['GhostDialogContent']])
    },
  )

  it('names a part that the package does not export', async () => {
    const { get } = await component({ headlessOnly: ['GhostDialogContent'] })
    const answer = await get({ name: 'GhostDialog', package: themes })

    expect(answer.families[0]).toMatchObject({
      import:
        "import { GhostDialog, GhostDialogTitle } from '@ghostvue/themes'",
      notExported: { [vue]: ['GhostDialogContent'] },
    })
    expect(namesIn(answer)).toEqual([['GhostDialog', 'GhostDialogTitle']])
  })

  it('repeats the detail level and adds styling hooks on request', async () => {
    const { get } = await component({
      fields: {
        GhostDialogTitle: {
          styling: {
            parts: [{ name: 'title', description: 'The heading. More.' }],
            states: [],
            cssProperties: [],
          },
        },
      },
    })

    expect(
      await get({ name: 'GhostDialogTitle', detail: 'styling' }),
    ).toMatchObject({
      detail: 'styling',
      families: [{ components: [{ parts: ['title // The heading.'] }] }],
    })
  })

  it('fails when a part of the family is corrupt', async () => {
    const { fail } = await component({
      fields: { GhostDialogTitle: { status: 'retired' } },
    })

    expect(await fail({ name: 'GhostDialog' })).toMatchObject({
      code: 'MANIFEST_INVALID',
      message: expect.stringContaining('ghost-dialog-title') as unknown,
    })
  })
})

describe('get_component stylesheets', () => {
  const base = { specifier: sheet('base') }
  const recipes = [
    {
      specifier: recipe('button'),
      family: 'button',
      includedInDefault: true,
      scope: 'self',
      requires: [base],
    },
    {
      specifier: recipe('link'),
      family: 'link',
      includedInDefault: true,
      scope: 'self',
      requires: [
        base,
        { specifier: recipe('button'), when: 'appearance="button"' },
      ],
    },
    {
      specifier: recipe('card'),
      family: 'choice',
      includedInDefault: true,
      scope: 'self',
      requires: [
        base,
        { specifier: recipe('button'), when: 'removable' },
        { specifier: recipe('link'), when: 'linked' },
      ],
    },
    {
      specifier: recipe('radio'),
      family: 'choice',
      includedInDefault: true,
      scope: 'self',
      requires: [base, { specifier: recipe('button') }],
    },
    {
      specifier: recipe('board'),
      family: 'board',
      includedInDefault: false,
      scope: 'host',
      requires: [base, { specifier: recipe('button') }],
    },
    // Takes the place of board.css, so no family lists it.
    {
      specifier: recipe('board-all'),
      family: 'board',
      includedInDefault: false,
      scope: 'host',
      requires: [base, { specifier: recipe('button') }],
    },
  ]
  const families = {
    button: ['GhostButton'],
    link: ['GhostLink'],
    choice: ['GhostRadioCard', 'GhostCheckboxCard'],
    board: ['GhostBoard'],
    form: ['GhostForm'],
  }
  const palettes = [sheet('tokens'), sheet('calm')]
  const stylesOf = async (name: string, pkg: Package) => {
    const { get } = await component({
      families,
      recipes,
      headlessOnly: ['GhostBoard'],
    })
    return (await get({ name, package: pkg })).families[0]?.styles
  }

  it('list what to load, in order, and when', async () => {
    expect(await stylesOf('GhostLink', themes)).toEqual({
      includedInDefault: true,
      scope: 'self',
      palettes,
      imports: [
        base,
        { specifier: recipe('button'), when: 'appearance="button"' },
        { specifier: recipe('link') },
      ],
    })
  })

  it('join the recipes of one family and drop a condition one does not have', async () => {
    expect(await stylesOf('GhostRadioCard', themes)).toMatchObject({
      imports: [
        base,
        { specifier: recipe('button') },
        { specifier: recipe('link'), when: 'linked' },
        { specifier: recipe('card') },
        { specifier: recipe('radio') },
      ],
    })
  })

  it('are found for a new component that has no specification yet', async () => {
    const { get } = await component({
      families: { rating: ['GhostStarRating'] },
      fields: { GhostStarRating: { relations: undefined } },
      recipes: [
        {
          specifier: recipe('star-rating'),
          family: 'star-rating',
          includedInDefault: true,
          scope: 'self',
          requires: [{ specifier: sheet('base') }],
        },
      ],
    })
    const { families } = await get({ name: 'GhostStarRating', package: themes })

    expect(families[0]).toMatchObject({
      family: 'star-rating',
      root: 'GhostStarRating',
      styles: {
        imports: [
          { specifier: sheet('base') },
          { specifier: recipe('star-rating') },
        ],
      },
    })
  })

  it('are the base alone for a family without a recipe', async () => {
    expect(await stylesOf('GhostForm', themes)).toMatchObject({
      includedInDefault: true,
      imports: [base],
    })
  })

  it('come with a headless family only for an opt-in recipe', async () => {
    expect(await stylesOf('GhostBoard', vue)).toEqual({
      includedInDefault: false,
      scope: 'host',
      palettes,
      imports: [
        base,
        { specifier: recipe('button') },
        { specifier: recipe('board') },
      ],
    })
    expect(await stylesOf('GhostLink', vue)).toBeUndefined()
  })
})

describe('get_component batches', () => {
  /** Ten families, of which three at most fit into one answer. */
  const large = Object.fromEntries(
    Array.from({ length: 10 }, (_, index) => {
      const letter = String.fromCharCode(65 + index)
      return [`family-${letter.toLowerCase()}`, [`GhostFamily${letter}`]]
    }),
  )
  const props = Array.from({ length: 80 }, (_, index) => ({
    name: `prop${String(index)}`,
    type: 'string',
    required: false,
    description: `Text that makes this answer longer than the others ${String(index)}.`,
    deprecated: false,
  }))
  const names = Object.values(large).flat()

  it('names what did not fit, and the list works as the next request', async () => {
    const { get } = await component({
      families: large,
      fields: Object.fromEntries(names.map((name) => [name, { props }])),
    })
    const asked = names.map((name) => name.replace('Ghost', '').toLowerCase())
    const seen: string[] = []
    let next: readonly string[] | undefined = asked
    let requests = 0
    while (next !== undefined) {
      const answer: Answer = await get({ names: next })
      expect(jsonBytes(answer)).toBeLessThanOrEqual(24_576)
      const fits = answer.families.length
      expect(answer.omitted).toEqual(
        fits === next.length ? undefined : next.slice(fits),
      )
      seen.push(...namesIn(answer).flat())
      next = answer.omitted
      requests += 1
    }

    expect(seen).toEqual(names)
    expect(requests).toBeGreaterThan(2)
  })

  it('answers with a first family of any size', async () => {
    const huge = Array.from({ length: 8 }, () => props)
      .flat()
      .map((prop, index) => ({ ...prop, name: `prop${String(index)}` }))
    const { get } = await component({
      families: large,
      fields: { GhostFamilyA: { props: huge } },
    })
    const answer = await get({ names: ['GhostFamilyA', 'GhostFamilyB'] })

    expect(jsonBytes(answer)).toBeGreaterThan(24_576)
    expect(namesIn(answer)).toEqual([['GhostFamilyA']])
    expect(answer.omitted).toEqual(['GhostFamilyB'])
  })

  it('fails as a whole and names every unknown component', async () => {
    const { fail } = await component({ headlessOnly: ['GhostSelectOption'] })

    expect(
      await fail({
        names: [
          'GhostDialog',
          'GhostDialogTitel',
          'GhostSelectOption',
          'GhostGone',
        ],
        package: themes,
      }),
    ).toMatchObject({
      code: 'NOT_FOUND',
      message:
        'Not in @ghostvue/themes: GhostDialogTitel, GhostSelectOption (only in @ghostvue/vue), GhostGone.',
      data: { suggestions: ['GhostDialogTitle', 'GhostDialog'] },
    })
  })

  it.each([vue, themes])(
    'never sends a client of %s to a part that no package exports',
    async (pkg) => {
      const { fail } = await component({ internal: ['GhostSelectOption'] })

      const error = await fail({ name: 'GhostSelectOption', package: pkg })
      expect(error.message).toBe(`No manifest for GhostSelectOption in ${pkg}.`)
      expect(error.data.suggestions).toEqual(['GhostSelect'])
    },
  )

  it('keeps an error short whatever was asked', async () => {
    const { fail } = await component()
    const error = await fail({
      names: Array.from({ length: 10 }, (_, index) =>
        String(index).repeat(5000),
      ),
    })

    expect(error.code).toBe('NOT_FOUND')
    expect(jsonBytes(error)).toBeLessThanOrEqual(1024)
  })

  it.each([
    [{}, 'name or names'],
    [{ name: 'GhostDialog', names: ['GhostSelect'] }, 'not both'],
    [{ names: [] }, 'name or names'],
    [{ names: Array.from({ length: 11 }, () => 'GhostDialog') }, 'names'],
    [{ names: ['GhostDialog'], detail: 'full' }, 'detail "full"'],
    [{ name: 'GhostDialog', parts: true, detail: 'full' }, 'detail "full"'],
  ])('rejects %j', async (args, reason) => {
    const { fail } = await component()

    expect(await fail(args)).toMatchObject({
      code: 'INVALID_INPUT',
      message: expect.stringContaining(reason) as unknown,
    })
  })
})
