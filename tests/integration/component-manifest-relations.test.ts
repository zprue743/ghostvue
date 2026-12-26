/** @vitest-environment node */

import { describe, expect, it } from 'vitest'

import {
  deriveRelations,
  loadSpecFamilies,
  validateAdditiveFields,
  validateManifestRelations,
  type ManifestEntry,
  type SpecFamily,
} from '../../scripts/lib/component-manifest-relations.js'
import {
  readWrapperPropDefaults,
  validateWrapperProps,
} from '../../scripts/lib/component-manifest-wrappers.js'

const HEADLESS = '@ghostvue/vue'
const THEMES = '@ghostvue/themes'

const menu: SpecFamily = {
  family: 'menu',
  path: 'docs/components/menu-spec.md',
  root: 'GhostMenu',
  components: ['GhostMenuIndicator', 'GhostMenu', 'GhostMenuItem'],
  approved: true,
}

// GhostMenuIndicator is listed by the specification but not exported.
const exported = {
  [HEADLESS]: new Set(['GhostMenu', 'GhostMenuItem']),
  [THEMES]: new Set(['GhostMenu', 'GhostMenuItem']),
}

function entry(
  name: string,
  packageName: string,
  fields: Record<string, unknown> = {},
): ManifestEntry {
  const directory = packageName === HEADLESS ? 'vue' : 'themes'
  return {
    file: `packages/${directory}/manifests/${name}.manifest.json`,
    manifest: { schemaVersion: '1.3.0', name, package: packageName, ...fields },
  }
}

const root = entry('GhostMenu', HEADLESS, {
  relations: { family: 'menu', root: 'GhostMenu', members: ['GhostMenuItem'] },
})
const item = entry('GhostMenuItem', HEADLESS, {
  relations: { family: 'menu', root: 'GhostMenu' },
})
const themedRoot = entry('GhostMenu', THEMES, {
  relations: {
    family: 'menu',
    root: 'GhostMenu',
    wraps: { name: 'GhostMenu', package: HEADLESS },
  },
})

function relationViolations(
  entries: ManifestEntry[],
  families: SpecFamily[] = [menu],
) {
  return validateManifestRelations(entries, { families, exported })
}

describe('component family relations', () => {
  it('lists exported members on the headless root only', () => {
    const derive = (name: string, packageName: string) =>
      deriveRelations({ name, package: packageName }, [menu], exported)

    expect(derive('GhostMenu', HEADLESS)).toEqual(root.manifest['relations'])
    expect(derive('GhostMenuItem', HEADLESS)).toEqual(
      item.manifest['relations'],
    )
    expect(derive('GhostMenu', THEMES)).toEqual(
      themedRoot.manifest['relations'],
    )
    expect(derive('GhostElsewhere', HEADLESS)).toBeUndefined()
  })

  it('records nothing before the specification is approved', () => {
    const draft = { ...menu, approved: false }
    expect(
      deriveRelations(
        { name: 'GhostMenu', package: HEADLESS },
        [draft],
        exported,
      ),
    ).toBeUndefined()
    expect(
      relationViolations(
        [entry('GhostMenu', HEADLESS), entry('GhostMenuItem', HEADLESS)],
        [draft],
      ),
    ).toEqual([])
  })

  it('accepts a complete family', () => {
    expect(relationViolations([root, item, themedRoot])).toEqual([])
  })

  it('rejects a component that no specification lists', () => {
    expect(
      relationViolations([root, item, entry('GhostStray', HEADLESS)]),
    ).toEqual([
      expect.stringContaining('GhostStray is in no component specification'),
    ])
  })

  it('rejects a member that has no manifest', () => {
    expect(relationViolations([root])).toEqual([
      expect.stringContaining(
        'member GhostMenuItem has no @ghostvue/vue manifest',
      ),
    ])
  })

  it('rejects a member the package does not export', () => {
    const indicator = entry('GhostMenuIndicator', HEADLESS, {
      relations: { family: 'menu', root: 'GhostMenu' },
    })
    const listed = entry('GhostMenu', HEADLESS, {
      relations: {
        family: 'menu',
        root: 'GhostMenu',
        members: ['GhostMenuIndicator', 'GhostMenuItem'],
      },
    })
    expect(relationViolations([root, item, indicator])).toEqual([])
    expect(relationViolations([listed, item, indicator])).toEqual([
      expect.stringContaining('member GhostMenuIndicator is not exported'),
    ])
  })

  it('rejects a component in two families', () => {
    const other = { ...menu, family: 'bar', root: 'GhostBar', path: 'bar' }
    expect(relationViolations([root, item], [menu, other])).toEqual(
      expect.arrayContaining([
        expect.stringContaining('GhostMenuItem is in two families: menu, bar'),
      ]),
    )
  })

  it('rejects a root and member that disagree', () => {
    const moved = entry('GhostMenuItem', HEADLESS, {
      relations: { family: 'menu', root: 'GhostMenuItem' },
    })
    expect(relationViolations([root, moved])).toEqual([
      expect.stringContaining(
        'member GhostMenuItem names the root GhostMenuItem',
      ),
    ])
    const alone = entry('GhostMenu', HEADLESS, {
      relations: { family: 'menu', root: 'GhostMenu' },
    })
    expect(relationViolations([alone, item])).toEqual([
      expect.stringContaining('GhostMenu does not list it as a member'),
    ])
  })

  it('rejects a wrapper of a component that does not exist', () => {
    const lost = entry('GhostMenu', THEMES, {
      relations: {
        family: 'menu',
        root: 'GhostMenu',
        wraps: { name: 'GhostMenuPanel', package: HEADLESS },
      },
    })
    expect(relationViolations([root, item, lost])).toEqual([
      expect.stringContaining(
        'wraps GhostMenuPanel, which @ghostvue/vue does not',
      ),
    ])
  })
})

describe('1.3.0 fields', () => {
  it('need schemaVersion 1.3.0', () => {
    expect(validateAdditiveFields([root])).toEqual([])
    expect(
      validateAdditiveFields([
        entry('GhostMenu', HEADLESS, { schemaVersion: '1.2.0', warnings: [] }),
        entry('GhostMenuItem', HEADLESS, {
          schemaVersion: '1.2.0',
          slots: [{ name: 'default', receivesBindings: false }],
        }),
      ]),
    ).toEqual([
      expect.stringContaining('warnings needs schemaVersion 1.3.0'),
      expect.stringContaining(
        'slots[].receivesBindings needs schemaVersion 1.3.0',
      ),
    ])
  })
})

describe('themed wrapper props', () => {
  const headless = entry('GhostMenu', HEADLESS, {
    props: [
      { name: 'placement', default: 'bottom' },
      { name: 'disabled' },
      { name: 'label' },
      { name: 'items', default: '[]' },
      { name: 'value', default: null },
    ],
  })

  const wrapper = (props: string) => `
    const options = { ${props} } satisfies Record<string, unknown>
    export const GhostMenu = defineComponent({
      name: 'GhostMenu',
      props: options,
      setup(props) {
        return () => h(Inner, { props: { placement: 'top' } })
      },
    })`

  const check = (props: string, entries: ManifestEntry[] = [headless]) =>
    validateWrapperProps(entries, [
      {
        name: 'GhostMenu',
        file: 'packages/themes/src/ghost-menu.ts',
        source: wrapper(props),
      },
    ])

  it('reads names and effective defaults from the component options', () => {
    expect(
      readWrapperPropDefaults(
        wrapper(`
          placement: { type: String as PropType<Placement>, default: 'bottom' },
          disabled: Boolean,
          label: { type: String, default: undefined },
          loop: { type: Boolean, default: true },
          items: { type: Array, default: () => [] },
          size: null,
        `),
      ),
    ).toEqual(
      new Map<string, unknown>([
        ['placement', 'bottom'],
        ['disabled', false],
        ['label', undefined],
        ['loop', true],
        ['items', '[]'],
        ['size', undefined],
      ]),
    )
  })

  it('accepts a wrapper that repeats or omits the headless defaults', () => {
    expect(
      check(`
        placement: { type: String, default: 'bottom' },
        disabled: Boolean,
        label: { type: String, default: undefined },
        items: { type: Array, default: () => [] },
        value: { type: Object, default: null },
      `),
    ).toEqual([])
    expect(check(`placement: { type: String, default: undefined }`)).toEqual([])
  })

  it('rejects an own prop or default without a themed manifest', () => {
    expect(check(`placement: { type: String, default: 'top' }`)).toEqual([
      expect.stringContaining('placement defaults to "top"'),
    ])
    expect(check(`size: { type: String, default: 'md' }`)).toEqual([
      expect.stringContaining('size is not a prop of the headless GhostMenu'),
    ])
  })

  it('accepts them once the themed manifest records them', () => {
    const themed = (props: unknown[]) => [
      headless,
      entry('GhostMenu', THEMES, { props }),
    ]
    const source = `
      placement: { type: String, default: 'top' },
      size: { type: String, default: 'md' },
    `
    expect(
      check(
        source,
        themed([
          { name: 'placement', default: 'top' },
          { name: 'size', default: 'md' },
        ]),
      ),
    ).toEqual([])
    expect(
      check(source, themed([{ name: 'placement' }, { name: 'size' }])),
    ).toHaveLength(2)
  })
})

describe('repository specifications', () => {
  it('resolve a compound menu into one family', async () => {
    const families = await loadSpecFamilies(process.cwd())
    expect(
      families.find(({ family }) => family === 'dropdown-menu'),
    ).toMatchObject({ root: 'GhostDropdownMenu', approved: true })
  })
})
