/** @vitest-environment node */

import { join } from 'node:path'

import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import {
  printValue,
  propValues,
  readExportedPropLiterals,
  readPropLiterals,
  typeParts,
  validatePropLiterals,
  validateValuesVersion,
  type PropLiterals,
} from '../../scripts/lib/component-manifest-values.js'
import {
  createMetaChecker,
  resetMetaCheckers,
} from '../../scripts/lib/component-manifests.js'
import { createRepositoryMcpBundle } from '../support/mcp-bundle'

const repositoryRoot = process.cwd()
const fixture = join(
  repositoryRoot,
  'tests/fixtures/component-manifests/sfc-values',
)

// Loading the TypeScript program can exceed Vitest's five-second default on a
// busy CI runner.
const META_CHECKER_TIMEOUT_MS = 60_000

afterAll(() => {
  resetMetaCheckers()
})

describe('literals of prop types', { timeout: META_CHECKER_TIMEOUT_MS }, () => {
  let props: Map<string, PropLiterals>
  let exported: Map<string, Map<string, PropLiterals>>

  beforeAll(() => {
    const checker = createMetaChecker(join(fixture, 'tsconfig.json'))
    const program = checker.getProgram()
    if (!program) throw new Error('the fixture has no program')
    props = readPropLiterals(program, join(fixture, 'src/GhostPanel.vue'))
    exported = readExportedPropLiterals(program, join(fixture, 'src/index.ts'))
  }, META_CHECKER_TIMEOUT_MS)

  it('lists what a closed type accepts, whatever name it has', () => {
    expect(props.get('side')).toEqual({
      values: ['bottom', 'end', 'start', 'top'],
    })
    expect(props.get('level')).toEqual({ values: [2, 3, 10] })
    expect(props.get('sort')).toEqual({
      values: ['asc', 'desc', false, null],
    })
    expect(props.get('mode')).toEqual({ values: ['many', 'single'] })
  })

  it('keeps the words of an open type and of an array apart', () => {
    expect(props.get('as')).toEqual({ words: ['div'] })
    expect(props.get('width')).toEqual({ words: ['fit'] })
    expect(props.get('resizable')).toEqual({
      words: ['bottom', 'end', 'start', 'top'],
    })
  })

  it('reads a type that contains itself', () => {
    expect(props.get('opened')).toEqual({ words: ['all'] })
  })

  // TypeScript rejects the plain string that such a list would show.
  it('has nothing to say about an enum or a boolean', () => {
    expect(props.has('density')).toBe(false)
    expect(props.has('open')).toBe(false)
  })

  it('reads the components of a package entry', () => {
    expect([...exported.keys()]).toEqual(['GhostPanelLink', 'GhostPanelBar'])
    expect(exported.get('GhostPanelBar')?.get('side')).toEqual({
      values: ['bottom', 'end', 'start', 'top'],
    })
    expect(exported.get('GhostPanelLink')?.get('as')).toEqual({
      words: ['a'],
    })
  })
})

describe('values of a manifest prop', () => {
  const sizes: PropLiterals = { values: ['lg', 'md', 'sm'] }

  it('follow the order of a type that is written out', () => {
    expect(propValues("'sm' | 'md' | 'lg'", sizes)).toEqual(['sm', 'md', 'lg'])
    expect(propValues('GhostSize', sizes)).toEqual(['lg', 'md', 'sm'])
    expect(propValues('GhostSize | null', sizes)).toEqual(['lg', 'md', 'sm'])
    expect(
      propValues("-1 | ('auto' | boolean)", {
        values: ['auto', -1, false, true],
      }),
    ).toEqual([-1, 'auto', false, true])
  })

  it('are left out for an open type', () => {
    expect(propValues('GhostWidth', { words: ['fit'] })).toBeUndefined()
    expect(propValues('boolean', undefined)).toBeUndefined()
  })

  it('stand next to the name of a type in the docs', () => {
    expect(typeParts({ type: 'GhostSize', values: ['lg', 2, null] })).toEqual([
      'GhostSize',
      "'lg' | 2 | null",
    ])
    expect(typeParts({ type: "'lg'", values: ['lg'] })).toEqual(["'lg'"])
    expect(typeParts({ type: 'string' })).toEqual(['string'])
  })

  it('need the schema version that has the field', () => {
    const entry = (schemaVersion: string) => ({
      file: 'ghost-panel.manifest.json',
      manifest: { schemaVersion, props: [{ name: 'size', values: ['sm'] }] },
    })
    expect(validateValuesVersion([entry('1.4.0')])).toEqual([])
    expect(validateValuesVersion([entry('1.3.0')])).toEqual([
      'ghost-panel.manifest.json: props[].values needs schemaVersion 1.4.0 or later (found 1.3.0)',
    ])
  })
})

describe('validatePropLiterals', () => {
  const check = (type: string, description: string, literals: PropLiterals) =>
    validatePropLiterals({
      file: 'ghost-panel.manifest.json',
      manifest: { props: [{ name: 'size', type, description }] },
      literals: new Map([['size', literals]]),
    })

  it('rejects a written-out type that the component has outgrown', () => {
    const values = ['lg', 'md', 'sm']
    expect(check("'sm' | 'md' | 'lg'", 'Size.', { values })).toEqual([])
    expect(check('GhostSize', 'Size.', { values })).toEqual([])
    expect(check("'sm' | 'md'", 'Size.', { values })).toEqual([
      expect.stringContaining("the component accepts 'lg' | 'md' | 'sm'"),
    ])
  })

  it('rejects a written-out type that is narrower or wider than the real one', () => {
    const words = ['fit']
    expect(check("'fit' | 'fill'", '`fit`.', { words })).toEqual([
      expect.stringContaining('accepts more than that'),
    ])
    expect(check("'fit' | string", 'Width.', { words })).toEqual([])
    expect(check('string', 'Size.', { values: ['sm'] })).toEqual([
      expect.stringContaining("the component accepts 'sm'"),
    ])
    expect(check('GhostSize | string', 'Size.', { values: ['sm'] })).toEqual([
      expect.stringContaining("the component accepts 'sm'"),
    ])
  })

  it.each([
    "'sm' | undefined",
    'keyof typeof sizes',
    '(typeof sizes)[number]',
    '`${Size}`',
  ])('accepts %s for a closed list', (type) => {
    expect(check(type, 'Size.', { values: ['sm'] })).toEqual([])
  })

  it('leaves alone what it cannot compare', () => {
    // A bigint is no literal that a manifest can hold.
    expect(check("'sm' | 1n", '`sm`.', { words: ['sm'] })).toEqual([])
    // The schema check names a manifest without a description.
    const manifest = { props: [{ name: 'size', type: 'string' }] }
    const literals = new Map([['size', { values: ['sm'] }]])
    const file = 'ghost-panel.manifest.json'
    expect(
      validatePropLiterals({ file, manifest: manifest, literals }),
    ).toEqual([])
    // A fixture repository can have manifests and no component to read.
    expect(
      validatePropLiterals({
        file,
        manifest: {
          props: [{ name: 'size', type: "'sm' | 'md'", description: 'Size.' }],
        },
        literals: undefined,
      }),
    ).toEqual([])
  })

  it('wants words behind a name in the first sentence of the description', () => {
    const words = ['fit', 2]
    expect(check('GhostWidth', 'As wide as `fit` or `2`.', { words })).toEqual(
      [],
    )
    expect(check("'fit' | 2 | string[]", 'Width.', { words })).toEqual([])
    // A word in running text does not read as a value.
    expect(check('GhostWidth', 'Has to fit, or `2`.', { words })).toEqual([
      expect.stringContaining('does not show that it accepts fit.'),
    ])
    expect(check('GhostWidth', 'Width. `fit` or `2`.', { words })).toEqual([
      expect.stringContaining('does not show that it accepts fit, 2.'),
    ])
  })
})

/** What a program that reads the answer would find as the type of a prop. */
const PROP_LINE = /^(\w+)\??: (.*?)(?: = .*?)? \/\/ /u

it(
  'no compact answer shows only the name of a closed list',
  { timeout: 2 * META_CHECKER_TIMEOUT_MS },
  async () => {
    const bundle = await createRepositoryMcpBundle(repositoryRoot)
    const program = createMetaChecker(
      join(repositoryRoot, 'packages/themes/tsconfig.json'),
    ).getProgram()
    const getComponent = bundle.tools.find(
      ({ name }) => name === 'get_component',
    )
    if (!program || !getComponent) throw new Error('nothing to compare')
    const hidden: string[] = []
    let lists = 0
    for (const directory of ['vue', 'themes']) {
      // The lists come from the types. Taking them from the manifests would
      // miss the very props whose `values` are missing.
      const components = readExportedPropLiterals(
        program,
        join(repositoryRoot, 'packages', directory, 'src/index.ts'),
      )
      for (const [name, literals] of components) {
        const { structuredContent } = await getComponent.call(
          { name, package: `@ghostvue/${directory}`, parts: false },
          {
            stamp: {
              version: '0.0.0',
              assetBundleId: `sha256:${'0'.repeat(64)}`,
              manifestSchemaId:
                'https://ghostvue.dev/schemas/v1/manifest.schema.json',
            },
          },
          () => undefined,
        )
        const { families = [] } = (structuredContent ?? {}) as {
          families?: { components: { name: string; props?: string[] }[] }[]
        }
        const lines = families
          .flatMap(({ components: parts }) => parts)
          .flatMap((part) => (part.name === name ? (part.props ?? []) : []))
        for (const line of lines) {
          const [, prop = '', type = ''] = PROP_LINE.exec(line) ?? []
          const found = literals.get(prop)
          if (!found || !('values' in found)) continue
          lists += 1
          const shown = type.split(' | ')
          const missing = found.values.filter(
            (value) => !shown.includes(printValue(value)),
          )
          if (missing.length > 0) hidden.push(`${name} ${line}`)
        }
      }
    }
    await bundle.dispose()

    expect(hidden).toEqual([])
    expect(lists).toBeGreaterThan(240)
  },
)
