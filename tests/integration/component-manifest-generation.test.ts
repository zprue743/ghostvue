/** @vitest-environment node */

import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'

import {
  buildDerivedContract,
  createMetaChecker,
  eventPayloadType,
  extractComponentMeta,
  mergeManifest,
  normalizeType,
  compareManifestMemberNames,
  sortUnionsInType,
  parseDefaultValue,
  pascalToKebab,
  resetMetaCheckers,
  serializeManifest,
  syncRepositoryManifests,
  type DerivedContract,
} from '../../scripts/lib/component-manifests.js'

const repositoryRoot = process.cwd()
const fixtureRoot = join(
  repositoryRoot,
  'tests/fixtures/component-manifests/sfc',
)
const widgetPath = join(fixtureRoot, 'src/GhostWidget.vue')
const fixtureTsconfig = join(fixtureRoot, 'tsconfig.json')

const prose = {
  schemaVersion: '1.0.0',
  source: 'handwritten',
  name: 'GhostWidget',
  package: '@ghostvue/vue',
  status: 'beta',
  description: 'Hand-authored widget summary.',
  props: [
    {
      name: 'disabled',
      type: 'string',
      required: false,
      description: 'Hand-authored disabled prose.',
      deprecated: true,
    },
  ],
  models: [
    {
      prop: 'open',
      event: 'update:open',
      type: 'string',
      description: 'Hand-authored model prose.',
    },
  ],
  events: [
    {
      name: 'close',
      payloadType: 'number',
      description: 'Hand-authored close prose.',
    },
  ],
  slots: [
    {
      name: 'default',
      props: [
        {
          name: 'open',
          type: 'string',
          description: 'Hand-authored slot prop prose.',
        },
      ],
      description: 'Hand-authored default slot prose.',
    },
  ],
  exposed: [
    {
      name: 'element',
      kind: 'method',
      type: 'string',
      description: 'Hand-authored expose prose.',
    },
  ],
  styling: {
    parts: [{ name: 'root', description: 'Widget root.' }],
    states: [{ name: 'open', description: 'Expanded.' }],
    cssProperties: [
      {
        name: '--ghost-widget-gap',
        description: 'Space between parts.',
      },
    ],
  },
  accessibility: {
    role: 'group',
    apgPattern: 'https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/',
    keyboard: {
      Enter: 'Toggle open.',
    },
    requiredAriaAttributes: ['aria-expanded'],
  },
  examples: ['widget-basic'],
}

function isJsonObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function parseJsonObject(text: string): Record<string, unknown> {
  const value: unknown = JSON.parse(text)
  if (!isJsonObject(value)) {
    throw new Error('expected a JSON object')
  }
  return value
}

function asPropList(value: unknown): Record<string, unknown>[] {
  if (!Array.isArray(value)) {
    throw new Error('expected a JSON array')
  }
  return value.filter(
    (item): item is Record<string, unknown> =>
      typeof item === 'object' && item !== null && !Array.isArray(item),
  )
}

async function fixturePackages(manifestsDir: string) {
  await mkdir(manifestsDir, { recursive: true })
  return [
    {
      directory: 'vue',
      name: '@ghostvue/vue' as const,
      srcDir: join(fixtureRoot, 'src'),
      manifestsDir,
      tsconfig: fixtureTsconfig,
    },
  ]
}

function derivedFromWidget() {
  const checker = createMetaChecker(fixtureTsconfig)
  const meta = extractComponentMeta(checker, widgetPath)
  return buildDerivedContract(meta, {
    name: 'GhostWidget',
    packageName: '@ghostvue/vue',
  })
}

// Cold checker creation under v8 coverage on CI runners can exceed Vitest's 5s default timeout.
const META_CHECKER_TIMEOUT_MS = 30_000
// The cold checker for the whole packages/vue program grows with the package and
// already takes 23-29s on CI runners, so it gets its own budget in beforeAll
// instead of being charged to whichever test runs first.
const VUE_CHECKER_WARMUP_TIMEOUT_MS = 120_000

const temporaryDirectories: string[] = []

async function createTempDir(prefix = 'ghost-manifests-'): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), prefix))
  temporaryDirectories.push(dir)
  return dir
}

afterEach(async () => {
  await Promise.all(
    temporaryDirectories
      .splice(0)
      .map((dir) => rm(dir, { recursive: true, force: true })),
  )
})

afterAll(() => {
  // Reuse the Volar/TypeScript checker across tests in this suite; none of
  // these tests mutate checked-in SFCs or tsconfigs on disk.
  resetMetaCheckers()
})

describe('manifest derivation helpers', () => {
  it('converts Ghost* names to kebab-case manifest filenames', () => {
    expect(pascalToKebab('GhostButton')).toBe('ghost-button')
    expect(pascalToKebab('GhostVisuallyHidden')).toBe('ghost-visually-hidden')
    expect(pascalToKebab('GhostDialogTrigger')).toBe('ghost-dialog-trigger')
  })

  it('normalizes vue-component-meta optional types and quote style', () => {
    expect(
      normalizeType('"button" | "submit" | undefined', { optional: true }),
    ).toBe("'button' | 'submit'")
    expect(
      normalizeType('(options?: FocusOptions | undefined) => void', {
        optional: true,
      }),
    ).toBe('(options?: FocusOptions) => void')
  })

  it('sorts union members into stable lexicographic order', () => {
    expect(normalizeType("'vertical' | 'horizontal'")).toBe(
      "'horizontal' | 'vertical'",
    )
    expect(normalizeType('"horizontal" | "vertical"')).toBe(
      "'horizontal' | 'vertical'",
    )
    expect(sortUnionsInType('null | HTMLInputElement')).toBe(
      'HTMLInputElement | null',
    )
    expect(sortUnionsInType("Array<'two' | 'one'>")).toBe(
      "Array<'one' | 'two'>",
    )
  })

  it('ignores `=>` when tracking angle-bracket and nesting depth', () => {
    expect(sortUnionsInType('(v: string) => string | undefined')).toBe(
      '(v: string) => string | undefined',
    )
    expect(sortUnionsInType('((page: number) => string) | undefined')).toBe(
      '((page: number) => string) | undefined',
    )
    expect(sortUnionsInType("(v: 'b' | 'a') => void")).toBe(
      "(v: 'a' | 'b') => void",
    )
    expect(sortUnionsInType("Array<(x: number) => 'b' | 'a'>")).toBe(
      "Array<(x: number) => 'a' | 'b'>",
    )
    expect(sortUnionsInType("Record<string, 'b' | 'a'>")).toBe(
      "Record<string, 'a' | 'b'>",
    )
  })

  it('compares manifest member names with a stable locale', () => {
    expect(compareManifestMemberNames('default', 'icon')).toBeLessThan(0)
    expect(compareManifestMemberNames('icon', 'default')).toBeGreaterThan(0)
    expect(compareManifestMemberNames('disabled', 'disabled')).toBe(0)
    expect(compareManifestMemberNames('ariaLabel', 'aria-label')).not.toBe(0)
    expect(compareManifestMemberNames('A', 'a')).toBeLessThan(0)
    expect(compareManifestMemberNames('a', 'A')).toBeGreaterThan(0)
  })

  it('parses literal defaults into JSON schema values', () => {
    expect(parseDefaultValue('"button"')).toEqual({
      present: true,
      value: 'button',
    })
    expect(parseDefaultValue('"single" as never')).toEqual({
      present: true,
      value: 'single',
    })
    expect(parseDefaultValue('false')).toEqual({ present: true, value: false })
    expect(parseDefaultValue('undefined')).toEqual({ present: false })
    expect(parseDefaultValue(undefined)).toEqual({ present: false })
  })

  it('maps emit tuples onto payload types', () => {
    expect(eventPayloadType('[]')).toBe('void')
    expect(eventPayloadType('[value: boolean]')).toBe('boolean')
    expect(eventPayloadType('[id: string, count: number]')).toBe(
      '[string, number]',
    )
  })
})

describe(
  'vue-component-meta extraction',
  { timeout: META_CHECKER_TIMEOUT_MS },
  () => {
    it('extracts props, models, events, slots, and exposed members', () => {
      const { derived, violations } = derivedFromWidget()
      expect(violations).toEqual([])
      expect(derived.name).toBe('GhostWidget')
      expect(derived.package).toBe('@ghostvue/vue')
      expect(derived.source).toBe('generated')

      expect(derived.props).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            name: 'disabled',
            type: 'boolean',
            default: false,
            required: false,
            deprecated: false,
          }),
          expect.objectContaining({
            name: 'variant',
            type: "'one' | 'two'",
            default: 'one',
            required: false,
          }),
          expect.objectContaining({
            name: 'count',
            type: 'number',
            required: true,
          }),
          expect.objectContaining({
            name: 'open',
            type: 'boolean',
            required: false,
          }),
        ]),
      )
      expect(derived.props.some((prop) => prop.name === 'class')).toBe(false)
      expect(derived.props.some((prop) => prop.name === 'key')).toBe(false)
      expect(derived.props.map((prop) => prop.name)).toEqual(
        [...derived.props.map((prop) => prop.name)].sort((left, right) =>
          compareManifestMemberNames(left, right),
        ),
      )

      expect(derived.models).toEqual([
        expect.objectContaining({
          prop: 'open',
          event: 'update:open',
          type: 'boolean',
        }),
      ])
      expect(derived.events.map((event) => event.name)).toEqual([
        'close',
        'select',
      ])
      expect(derived.slots.map((slot) => slot.name)).toEqual([
        'default',
        'icon',
      ])
      expect(derived.exposed.map((member) => member.name)).toEqual(
        [...derived.exposed.map((member) => member.name)].sort((left, right) =>
          compareManifestMemberNames(left, right),
        ),
      )
      expect(derived.events).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ name: 'close', payloadType: 'void' }),
          expect.objectContaining({ name: 'select', payloadType: 'string' }),
        ]),
      )

      const defaultSlot = derived.slots.find((slot) => slot.name === 'default')
      const iconSlot = derived.slots.find((slot) => slot.name === 'icon')
      expect(defaultSlot?.props).toEqual([
        expect.objectContaining({ name: 'open', type: 'boolean' }),
      ])
      expect(iconSlot?.props).toEqual([])

      expect(derived.exposed).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            name: 'element',
            kind: 'property',
            type: 'HTMLDivElement | null',
          }),
          expect.objectContaining({
            name: 'focus',
            kind: 'method',
          }),
        ]),
      )
    })
  },
)

describe(
  'hand-authored field preservation',
  { timeout: META_CHECKER_TIMEOUT_MS },
  () => {
    it('keeps prose, styling, accessibility, and examples while refreshing types', () => {
      const { derived } = derivedFromWidget()
      const merged = mergeManifest(derived, prose)

      expect(merged.source).toBe('generated')
      expect(merged.status).toBe('beta')
      expect(merged.description).toBe('Hand-authored widget summary.')
      expect(merged.examples).toEqual(['widget-basic'])
      expect(merged.styling).toEqual(prose.styling)
      expect(merged.accessibility).toEqual(prose.accessibility)

      const disabled = merged.props.find((prop) => prop.name === 'disabled')
      expect(disabled).toMatchObject({
        type: 'boolean',
        default: false,
        deprecated: false,
        description: 'Hand-authored disabled prose.',
      })

      const openModel = merged.models.find((model) => model.prop === 'open')
      expect(openModel).toMatchObject({
        type: 'boolean',
        description: 'Hand-authored model prose.',
      })

      const close = merged.events.find((event) => event.name === 'close')
      expect(close).toMatchObject({
        payloadType: 'void',
        description: 'Hand-authored close prose.',
      })

      const defaultSlot = merged.slots.find((slot) => slot.name === 'default')
      expect(defaultSlot?.description).toBe('Hand-authored default slot prose.')
      expect(defaultSlot?.props).toEqual([
        expect.objectContaining({
          name: 'open',
          type: 'boolean',
          description: 'Hand-authored slot prop prose.',
        }),
      ])

      const element = merged.exposed.find((member) => member.name === 'element')
      expect(element).toMatchObject({
        kind: 'property',
        type: 'HTMLDivElement | null',
        description: 'Hand-authored expose prose.',
      })
    })

    it('uses JSDoc when a member has no existing prose', () => {
      const { derived } = derivedFromWidget()
      const merged = mergeManifest(derived, null)
      const disabled = merged.props.find((prop) => prop.name === 'disabled')
      expect(disabled?.description).toBe('Prevents activation.')
      expect(merged.description).toBe('Public GhostWidget component.')
      expect(merged.status).toBe('experimental')
    })
  },
)

describe(
  'manifest sync check and write',
  { timeout: META_CHECKER_TIMEOUT_MS },
  () => {
    it('fails check when a generated manifest is stale versus the SFC', async () => {
      const manifestsDir = await createTempDir('ghost-manifests-')
      const packages = await fixturePackages(manifestsDir)

      const written = await syncRepositoryManifests({
        repositoryRoot,
        write: true,
        packages,
      })
      expect(written.ok).toBe(true)
      expect(written.written).toEqual([
        'packages/vue/manifests/ghost-widget.manifest.json',
      ])

      const manifestPath = join(manifestsDir, 'ghost-widget.manifest.json')
      const fresh = parseJsonObject(await readFile(manifestPath, 'utf8'))
      const staleProps = asPropList(fresh['props']).map((prop) =>
        prop['name'] === 'count' ? { ...prop, type: 'string' } : prop,
      )
      await writeFile(
        manifestPath,
        serializeManifest({ ...fresh, props: staleProps }),
      )

      const check = await syncRepositoryManifests({
        repositoryRoot,
        write: false,
        packages,
      })
      expect(check.ok).toBe(false)
      expect(check.violations.some((item) => item.includes('stale'))).toBe(true)
    })

    it('rewrites machine fields without dropping later hand-authored edits', async () => {
      const manifestsDir = await createTempDir('ghost-manifests-')
      const packages = await fixturePackages(manifestsDir)

      await syncRepositoryManifests({
        repositoryRoot,
        write: true,
        packages,
      })

      const manifestPath = join(manifestsDir, 'ghost-widget.manifest.json')
      const generated = parseJsonObject(await readFile(manifestPath, 'utf8'))
      generated['description'] = 'Edited after the first write.'
      generated['examples'] = ['widget-basic', 'widget-disabled']
      await writeFile(manifestPath, serializeManifest(generated))

      const again = await syncRepositoryManifests({
        repositoryRoot,
        write: true,
        packages,
      })
      expect(again.ok).toBe(true)

      const refreshed = parseJsonObject(await readFile(manifestPath, 'utf8'))
      expect(refreshed['description']).toBe('Edited after the first write.')
      expect(refreshed['examples']).toEqual(['widget-basic', 'widget-disabled'])
      expect(refreshed['source']).toBe('generated')

      const check = await syncRepositoryManifests({
        repositoryRoot,
        write: false,
        packages,
      })
      expect(check.ok).toBe(true)
    })

    it('ignores unrelated generated manifests only in component-scoped checks', async () => {
      const manifestsDir = await createTempDir('ghost-scoped-manifests-')
      const packages = await fixturePackages(manifestsDir)
      await syncRepositoryManifests({ repositoryRoot, write: true, packages })
      await writeFile(
        join(manifestsDir, 'ghost-unrelated.manifest.json'),
        serializeManifest({
          ...prose,
          name: 'GhostUnrelated',
          source: 'generated',
        }),
      )
      const scoped = await syncRepositoryManifests({
        repositoryRoot,
        packages,
        componentNames: ['GhostWidget'],
      })
      expect(scoped.ok).toBe(true)
      expect(scoped.checked).toEqual([
        'packages/vue/manifests/ghost-widget.manifest.json',
      ])
      expect(
        (await syncRepositoryManifests({ repositoryRoot, packages })).ok,
      ).toBe(false)
    })

    it('allows leftover handwritten manifests when no matching SFC exists', async () => {
      const manifestsDir = await createTempDir('ghost-manifests-')
      const packages = await fixturePackages(manifestsDir)
      await writeFile(
        join(manifestsDir, 'ghost-button.manifest.json'),
        serializeManifest({
          ...prose,
          name: 'GhostButton',
          source: 'handwritten',
          description: 'Legacy handwritten contract.',
        }),
      )

      const result = await syncRepositoryManifests({
        repositoryRoot,
        write: true,
        packages,
      })
      expect(result.ok).toBe(true)

      const leftover = parseJsonObject(
        await readFile(
          join(manifestsDir, 'ghost-button.manifest.json'),
          'utf8',
        ),
      )
      expect(leftover['source']).toBe('handwritten')
    })

    it('fails when a generated manifest has no matching SFC', async () => {
      const manifestsDir = await createTempDir('ghost-manifests-')
      const packages = [
        {
          directory: 'vue',
          name: '@ghostvue/vue' as const,
          srcDir: join(manifestsDir, 'empty-src'),
          manifestsDir,
          tsconfig: fixtureTsconfig,
        },
      ]
      await mkdir(join(manifestsDir, 'empty-src'), { recursive: true })
      await writeFile(
        join(manifestsDir, 'ghost-gone.manifest.json'),
        serializeManifest({
          ...prose,
          name: 'GhostGone',
          source: 'generated',
        }),
      )

      const result = await syncRepositoryManifests({
        repositoryRoot,
        write: false,
        packages,
      })
      expect(result.ok).toBe(false)
      expect(
        result.violations.some((item) =>
          item.includes('no matching Ghost*.vue'),
        ),
      ).toBe(true)
    })
  },
)

describe(
  'TSDoc descriptions from shipped components',
  { timeout: META_CHECKER_TIMEOUT_MS },
  () => {
    const vueTsconfig = join(repositoryRoot, 'packages/vue/tsconfig.json')

    beforeAll(() => {
      // createMetaChecker caches per tsconfig, so derive() reuses this checker.
      // Construction is lazy: the first extraction builds and type-checks the
      // program, so extract one shipped component here to pay that cost once.
      extractComponentMeta(
        createMetaChecker(vueTsconfig),
        join(repositoryRoot, 'packages/vue/src/GhostVisuallyHidden.vue'),
      )
    }, VUE_CHECKER_WARMUP_TIMEOUT_MS)

    function derive(name: string) {
      const checker = createMetaChecker(vueTsconfig)
      const meta = extractComponentMeta(
        checker,
        join(repositoryRoot, `packages/vue/src/${name}.vue`),
      )
      const { derived, violations } = buildDerivedContract(meta, {
        name,
        packageName: '@ghostvue/vue',
      })
      expect(violations).toEqual([])
      return derived
    }

    async function checkedIn(name: string): Promise<Record<string, unknown>> {
      return parseJsonObject(
        await readFile(
          join(
            repositoryRoot,
            `packages/vue/manifests/${pascalToKebab(name)}.manifest.json`,
          ),
          'utf8',
        ),
      )
    }

    function descriptionOf(list: unknown, name: string): unknown {
      return asPropList(list).find((item) => item['name'] === name)?.[
        'description'
      ]
    }

    it('fills GhostVisuallyHidden prop descriptions from TSDoc and keeps checked-in prose', async () => {
      const derived = derive('GhostVisuallyHidden')
      // TSDoc on GhostVisuallyHiddenProps reaches the derived contract.
      expect(descriptionOf(derived.props, 'as')).toBe(
        'Root tag valid in the parent context (`th` in a row, `li` in a list).',
      )
      expect(descriptionOf(derived.props, 'focusable')).toBe(
        'Reveal while focus is inside. Required if the slot is focusable (skip links).',
      )
      // With no manifest yet, TSDoc becomes the manifest description.
      const fresh = mergeManifest(derived, null)
      expect(descriptionOf(fresh.props, 'as')).toBe(
        descriptionOf(derived.props, 'as'),
      )
      // Hand-authored manifest prose wins on regeneration.
      const existing = await checkedIn('GhostVisuallyHidden')
      const merged = mergeManifest(derived, existing)
      expect(descriptionOf(merged.props, 'focusable')).toBe(
        descriptionOf(existing['props'], 'focusable'),
      )
      expect(merged.description).toBe(existing['description'])
    })

    it('fills GhostButton exposed descriptions from TSDoc and keeps checked-in prose', async () => {
      const derived = derive('GhostButton')
      // GhostButtonExposed TSDoc flows through defineExpose<GhostButtonExposed>.
      expect(descriptionOf(derived.exposed, 'element')).toBe(
        'The native button element after mount, or `null` before mount.',
      )
      expect(descriptionOf(derived.exposed, 'focus')).toBe(
        'Moves focus to the native button when it is mounted and enabled.',
      )
      const fresh = mergeManifest(derived, null)
      expect(descriptionOf(fresh.exposed, 'blur')).toBe(
        'Removes focus from the native button when it is mounted.',
      )
      const existing = await checkedIn('GhostButton')
      const merged = mergeManifest(derived, existing)
      expect(descriptionOf(merged.exposed, 'blur')).toBe(
        descriptionOf(existing['exposed'], 'blur'),
      )
      expect(merged.description).toBe(existing['description'])
    })

    it('prints what a prop typed by a type parameter accepts', () => {
      expect(
        derive('GhostSelect').props.find(({ name }) => name === 'multiple')
          ?.type,
      ).toBe('boolean')
    })

    it('preserves the public template-ref contract of the generic GhostSelect root', () => {
      expect(
        derive('GhostSelect').exposed.map(({ name, kind, type }) => ({
          name,
          kind,
          type,
        })),
      ).toEqual([
        { name: 'blur', kind: 'method', type: '() => void' },
        { name: 'element', kind: 'property', type: 'HTMLElement | null' },
        {
          name: 'focus',
          kind: 'method',
          type: '(options?: FocusOptions) => void',
        },
      ])
    })
  },
)

describe(
  'repository manifests check',
  // Two cold checkers, the headless and the themed package, and every
  // component of both.
  { timeout: 3 * META_CHECKER_TIMEOUT_MS },
  () => {
    it('passes on the current repository', async () => {
      const result = await syncRepositoryManifests({
        repositoryRoot,
        write: false,
      })
      expect(result.violations).toEqual([])
      expect(result.ok).toBe(true)
    })
  },
)

describe('mergeManifest derived contract', () => {
  it('keeps the human-written summary after description and never invents one', () => {
    const derived: DerivedContract = {
      schemaVersion: '1.2.0',
      source: 'generated',
      name: 'GhostWidget',
      package: '@ghostvue/vue',
      description: 'JSDoc paragraph about the widget.',
      props: [],
      models: [],
      events: [],
      slots: [],
      exposed: [],
    }
    const merged = mergeManifest(derived, {
      ...prose,
      summary: 'Widget for trying things out.',
    })
    expect(merged.summary).toBe('Widget for trying things out.')
    expect(Object.keys(merged).slice(5, 7)).toEqual(['description', 'summary'])

    // A missing summary stays missing so `pnpm manifests` reports it instead
    // of shipping a truncated description on the catalog card.
    expect(mergeManifest(derived, prose)).not.toHaveProperty('summary')
    expect(mergeManifest(derived, undefined)).not.toHaveProperty('summary')
  })

  it('serializes a stable JSON document', () => {
    const derived: DerivedContract = {
      schemaVersion: '1.0.0',
      source: 'generated',
      name: 'GhostWidget',
      package: '@ghostvue/vue',
      description: '',
      props: [],
      models: [],
      events: [],
      slots: [],
      exposed: [],
    }
    const merged = mergeManifest(derived, prose)
    expect(serializeManifest(merged)).toContain('"source": "generated"')
  })

  it('attaches approved spec metadata while preserving existing manifest prose and stability status', () => {
    const derived: DerivedContract = {
      schemaVersion: '1.0.0',
      source: 'generated',
      name: 'GhostWidget',
      package: '@ghostvue/vue',
      description: '',
      props: [],
      models: [],
      events: [],
      slots: [],
      exposed: [],
    }
    const merged = mergeManifest(derived, prose, {
      path: 'docs/components/widget-spec.md',
      status: 'approved',
      evidence: 'Approved in PR #1.',
    })
    expect(merged.status).toBe('beta')
    expect(merged.description).toBe('Hand-authored widget summary.')
    expect(merged.spec).toEqual({
      path: 'docs/components/widget-spec.md',
      status: 'approved',
      evidence: 'Approved in PR #1.',
    })
  })

  it('drops a stale spec reference when the spec is no longer approved, keeping other prose', () => {
    const derived: DerivedContract = {
      schemaVersion: '1.0.0',
      source: 'generated',
      name: 'GhostWidget',
      package: '@ghostvue/vue',
      description: '',
      props: [],
      models: [],
      events: [],
      slots: [],
      exposed: [],
    }
    // The existing manifest still advertises an approval from an earlier
    // generation; without approved frontmatter it must not survive the merge.
    const previouslyApproved = {
      ...prose,
      spec: {
        path: 'docs/components/widget-spec.md',
        status: 'approved',
        evidence: 'Approved in PR #1.',
      },
    }
    const merged = mergeManifest(derived, previouslyApproved, undefined)
    expect(merged.status).toBe('beta')
    expect(merged.description).toBe('Hand-authored widget summary.')
    expect(merged.spec).toBeUndefined()
    expect(serializeManifest(merged)).not.toContain('"spec"')
  })
})
