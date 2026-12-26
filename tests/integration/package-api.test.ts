/** @vitest-environment node */

import { resolve } from 'node:path'

import { beforeAll, describe, expect, it, vi } from 'vitest'

// @ts-expect-error -- no hand-written declarations
import { readPublicValueExportNames as readNames } from '../../scripts/lib/component-registries.js'
import {
  readPackageApi,
  type ComposableRecord,
} from '../../scripts/lib/package-api.js'

vi.mock('typescript', async (importOriginal) => {
  const { shareSourceFiles } = await import('../support/shared-source-files')
  return shareSourceFiles(await importOriginal())
})

const panelManifest = {
  name: 'GhostPanel',
  package: '@ghostvue/vue',
  props: [{ name: 'size', description: 'Panel size.' }],
  slots: [],
  exposed: [],
}

/** Each read type-checks its entry, so tests of one entry share the result. */
function once<T>(create: () => T): () => T {
  let made: { value: T } | undefined
  return () => (made ??= { value: create() }).value
}

const readFixture = (manifests?: Record<string, unknown>[]) =>
  readPackageApi({
    entry: resolve('tests/fixtures/package-api/index.ts'),
    packageName: '@ghostvue/vue',
    ...(manifests ? { manifests } : {}),
  })

const readPanel = once(() => readFixture([panelManifest]))

const readWorkspace = {
  vue: once(() =>
    readPackageApi({
      entry: resolve('packages/vue/src/index.ts'),
      packageName: '@ghostvue/vue',
    }),
  ),
  themes: once(() =>
    readPackageApi({
      entry: resolve('packages/themes/src/index.ts'),
      packageName: '@ghostvue/themes',
    }),
  ),
}

const readPublicValueExportNames = readNames as (
  repositoryRoot: string,
) => Promise<Record<string, ReadonlySet<string>>>

// Each case starts a TypeScript program.
describe('readPackageApi', { timeout: 30_000 }, () => {
  it('lists exported components, without types and other values', () => {
    expect(readPanel().exports).toEqual(['GhostPanel', 'GhostShared'])
  })

  it('lists exported composables only, sorted by name', () => {
    expect(
      readPanel().composables.map((composable) => composable.name),
    ).toEqual(['useGhostPanel', 'useGhostPlain', 'useOutsideClick'])
  })

  it('writes a one-line signature with public type names', () => {
    const [panel, plain, outside] = readPanel().composables
    expect(panel?.signature).toBe(
      'useGhostPanel(options: UseGhostPanelOptions): UseGhostPanelReturn',
    )
    // A result without a type name is listed in `returns`.
    expect(plain?.signature).toBe(
      'useGhostPlain(): ReturnType<typeof useGhostPlain>',
    )
    expect(outside?.signature).toMatch(
      /^useOutsideClick\(element: \(\) => Element \| null, options\?: \{.*\}\): void$/,
    )
  })

  it('takes the first paragraph of the documentation', () => {
    expect(readPanel().composables[0]?.description).toBe(
      'Panel state for your own markup.',
    )
  })

  it('writes a linked name as code', () => {
    expect(readPanel().composables[1]?.description).toBe(
      'Attributes for a plain element, unlike `useGhostPanel`.',
    )
  })

  it('expands options and results and leaves private members out', () => {
    const { composables, violations } = readPanel()
    expect(violations).toEqual([])
    expect(composables[0]?.options).toEqual([
      {
        name: 'defaultOpen',
        type: 'boolean',
        required: false,
        description: 'Whether the panel starts open.',
      },
      {
        name: 'title',
        type: '() => string',
        required: true,
        description: 'Reads the title.',
      },
      {
        name: 'size',
        type: "'sm' | 'md'",
        required: false,
        description: 'Panel size.',
      },
    ])
    expect(composables[0]?.returns).toEqual([
      {
        name: 'isOpen',
        type: 'boolean',
        required: true,
        description: 'Whether the panel is open.',
      },
      {
        name: 'open',
        type: '() => void',
        required: true,
        description: 'Opens the panel.',
      },
    ])
    expect(composables[1]).not.toHaveProperty('options')
    expect(composables[2]).not.toHaveProperty('returns')
  })

  it('reads built declarations like the source', () => {
    // The checker prints the source type without the module it comes from.
    expect(
      readPackageApi({
        entry: resolve('tests/fixtures/package-api/declarations.d.ts'),
        packageName: '@ghostvue/vue',
      }).composables[0]?.returns,
    ).toEqual([
      {
        name: 'element',
        type: 'ShallowRef<HTMLElement | null, HTMLElement | null>',
        required: true,
        description: 'Root element after mount.',
      },
    ])
  })

  it('reports a member without a description', () => {
    expect(readFixture().violations).toEqual([
      'useGhostPanel: option "size" has no description; add a JSDoc comment',
    ])
  })
})

describe('workspace packages', () => {
  // The registries generate both barrels, so they are the independent list.
  it.each(['vue', 'themes'] as const)(
    'lists every component @ghostvue/%s exports',
    async (directory) => {
      const names = await readPublicValueExportNames(resolve('.'))
      const packageName = `@ghostvue/${directory}` as const
      const { exports } = readWorkspace[directory]()
      expect(exports).toEqual(
        [...(names[packageName] ?? [])]
          .filter((name) => /^Ghost[A-Z]/.test(name))
          .sort(),
      )
      expect(exports.length).toBeGreaterThan(150)
    },
    30_000,
  )

  it('leaves composables to the package that owns them', () => {
    expect(readWorkspace.themes().composables).toEqual([])
  }, 30_000)
})

describe('@ghostvue/vue composables', () => {
  let composables: ComposableRecord[]
  const find = (name: string) =>
    composables.find((composable) => composable.name === name)

  beforeAll(() => {
    composables = readWorkspace.vue().composables
  }, 30_000)

  it('show optional and generic arguments', () => {
    expect(find('useGhostDialog')?.signature).toBe(
      'useGhostDialog(options?: UseGhostDialogOptions): UseGhostDialogReturn',
    )
    expect(find('useGhostDataTable')?.signature).toBe(
      'useGhostDataTable<TData>(options: UseGhostDataTableOptions<TData>): UseGhostDataTableReturn<TData>',
    )
  })

  it('expand the options of a composable with conditional arguments', () => {
    expect(
      find('useGhostSelect')?.options?.map((option) => option.name),
    ).toContain('defaultValue')
  })

  it('leave out members that only the parts use', () => {
    const names = find('useGhostCheckboxGroup')?.returns?.map(
      (member) => member.name,
    )
    expect(names).toContain('toggle')
    expect(names?.filter((name) => name.startsWith('_'))).toEqual([])
  })
})
