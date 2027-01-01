/** @vitest-environment node */

import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'

import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { readThemeStylesheets } from '../../scripts/lib/theme-stylesheets.js'
import {
  createRepositoryMcpBundle,
  type RepositoryMcpBundle,
} from '../support/mcp-bundle'

/*
 * `get_component` over the components of this repository. The compact answer is
 * written from the manifests, so this reads the manifests on its own and
 * compares every line.
 */

const root = process.cwd()

type Package = '@ghostvue/vue' | '@ghostvue/themes'
type Named = Record<string, unknown> & { name: string; description: string }

interface Manifest {
  readonly name: string
  readonly status: string
  /** None before the specification is approved. */
  readonly relations?: {
    readonly family: string
    readonly root: string
    readonly members?: readonly string[]
  }
  readonly props: readonly (Named & {
    type: string
    values?: readonly unknown[]
    default?: unknown
    required: boolean
  })[]
  readonly models: readonly { prop: string }[]
  readonly events: readonly (Named & { payloadType: string })[]
  readonly slots: readonly (Named & {
    receivesBindings: boolean
    bindingType?: string
    props: readonly { name: string; type: string }[]
  })[]
  readonly dynamicSlots?: readonly { pattern: string }[]
  readonly exposed: readonly Named[]
  readonly host?: unknown
  readonly setup?: {
    readonly providers: readonly { names: string[]; required: boolean }[]
    readonly portal: string
  }
  readonly styling: {
    readonly parts: readonly Named[]
    readonly states: readonly Named[]
    readonly attributes?: readonly Named[]
    readonly cssProperties: readonly Named[]
  }
  readonly accessibility: {
    readonly role: string
    readonly keyboard: Record<string, string>
    readonly requiredAriaAttributes: readonly string[]
  }
  readonly examples: readonly string[]
}

interface Component {
  readonly name: string
  readonly status: string
  readonly props?: string[]
  readonly models?: string[]
  readonly events?: string[]
  readonly slots?: string[]
  readonly exposed?: string[]
  readonly examples?: string[]
  readonly accessibility: { role: string; aria?: string[]; keyboard?: string[] }
  readonly setup?: { providers?: string[]; portal?: string }
  readonly host?: unknown
  readonly parts?: string[]
  readonly states?: string[]
  readonly attributes?: string[]
  readonly cssProperties?: string[]
}

interface Answer {
  readonly families: readonly {
    readonly family: string
    readonly root: string
    readonly import: string
    readonly styles?: {
      readonly includedInDefault: boolean
      readonly scope: string
      readonly palettes: readonly string[]
      readonly imports: readonly { specifier: string; when?: string }[]
    }
    readonly components: readonly Component[]
    readonly notExported?: Record<string, string[]>
  }[]
  readonly omitted?: readonly string[]
}

let bundle: RepositoryMcpBundle
let manifests: Record<Package, Map<string, Manifest>>
/** Components each package exports. */
let exported: Record<Package, Set<string>>

async function readManifests(directory: string) {
  const path = join(root, 'packages', directory, 'manifests')
  const files = await Promise.all(
    (await readdir(path)).map(
      async (file) =>
        JSON.parse(await readFile(join(path, file), 'utf8')) as Manifest,
    ),
  )
  return new Map(files.map((manifest) => [manifest.name, manifest]))
}

beforeAll(async () => {
  bundle = await createRepositoryMcpBundle(root)
  manifests = {
    '@ghostvue/vue': await readManifests('vue'),
    '@ghostvue/themes': await readManifests('themes'),
  }
  const lists = JSON.parse(
    await readFile(
      new URL('component-exports.json', bundle.assetsDirectory),
      'utf8',
    ),
  ) as Record<Package, { exports: string[] }>
  const componentsOf = (pkg: Package) =>
    new Set(
      lists[pkg].exports.filter((name) => manifests['@ghostvue/vue'].has(name)),
    )
  exported = {
    '@ghostvue/vue': componentsOf('@ghostvue/vue'),
    '@ghostvue/themes': componentsOf('@ghostvue/themes'),
  }
}, 60_000)

afterAll(async () => {
  await bundle.dispose()
})

async function get(args: Record<string, unknown>): Promise<Answer> {
  const tool = bundle.tools.find(({ name }) => name === 'get_component')
  const result = await tool?.call(
    args,
    {
      stamp: {
        version: '0.9.0',
        assetBundleId: 'sha256:0',
        manifestSchemaId:
          'https://ghostvue.dev/schemas/v1/manifest.schema.json',
      },
    },
    () => undefined,
  )
  if (result?.structuredContent === undefined) {
    throw new Error(JSON.stringify(result?.content))
  }
  return result.structuredContent as unknown as Answer
}

/** Entries by name: the headless ones, replaced by the themed ones. */
function entriesOf<Entry extends { name: string }>(
  sources: readonly Manifest[],
  read: (manifest: Manifest) => readonly Entry[] | undefined,
): Entry[] {
  const byName: Record<string, Entry> = {}
  for (const source of sources)
    for (const entry of read(source) ?? []) byName[entry.name] = entry
  return Object.values(byName)
}

/** Text of a line before its description. */
const signatures = (lines: readonly string[] = []) =>
  lines.map((line) => line.slice(0, line.indexOf(' // '))).sort()

const union = (lists: readonly (readonly string[])[]) =>
  [...new Set(lists.flat())].sort()

const sorted = (list: readonly string[] = []) => [...list].sort()

describe.each<Package>(['@ghostvue/vue', '@ghostvue/themes'])(
  'get_component for %s',
  (pkg) => {
    /** What the manifests say, in the shape of {@link actual}. */
    function expected(name: string) {
      const headless = manifests['@ghostvue/vue'].get(name)
      if (headless === undefined) throw new Error(`No manifest for ${name}`)
      const themed =
        pkg === '@ghostvue/themes' ? manifests[pkg].get(name) : undefined
      const sources = themed ? [headless, themed] : [headless]
      const own = themed ?? headless
      const setup = own.setup ?? headless.setup
      const names = (
        read: (manifest: Manifest) => readonly Named[] = () => [],
      ) => entriesOf(sources, read).map((entry) => entry.name)
      return {
        name,
        status: own.status,
        props: entriesOf(sources, ({ props }) => props)
          .map(
            (prop) =>
              `${prop.name}${prop.required ? '' : '?'}: ${prop.values?.map((value) => JSON.stringify(value).replaceAll('"', "'")).join(' | ') ?? prop.type}${'default' in prop ? ` = ${JSON.stringify(prop.default)}` : ''}`,
          )
          .sort(),
        models: union(
          sources.map(({ models }) => models.map(({ prop }) => prop)),
        ),
        events: entriesOf(sources, ({ events }) => events)
          .map((event) => `${event.name}: ${event.payloadType}`)
          .sort(),
        slots: [
          ...entriesOf(sources, ({ slots }) => slots).map(
            (slot) =>
              `${slot.name}(${slot.props.length > 0 ? slot.props.map((binding) => `${binding.name}: ${binding.type}`).join(', ') : (slot.bindingType ?? '')})`,
          ),
          ...(headless.dynamicSlots ?? []).map(({ pattern }) => pattern),
        ].sort(),
        exposed: names(({ exposed }) => exposed).sort(),
        examples: themed?.examples.length ? themed.examples : headless.examples,
        role: own.accessibility.role,
        aria: union(
          sources.map(({ accessibility }) => [
            ...accessibility.requiredAriaAttributes,
          ]),
        ),
        keyboard: union(
          sources.map(({ accessibility }) =>
            Object.keys(accessibility.keyboard),
          ),
        ),
        providers: (setup?.providers ?? [])
          .filter(({ required }) => required)
          .map((provider) => provider.names.join(' | ')),
        portal: setup?.portal ?? 'never',
        host: own.host ?? headless.host,
        parts: names(({ styling }) => styling.parts).sort(),
        states: names(({ styling }) => styling.states).sort(),
        attributes: names(({ styling }) => styling.attributes ?? []).sort(),
        cssProperties: names(({ styling }) => styling.cssProperties).sort(),
      }
    }

    /** What an answer says about one component. */
    function actual(component: Component) {
      const dynamic = new Set(
        (
          manifests['@ghostvue/vue'].get(component.name)?.dynamicSlots ?? []
        ).map(({ pattern }) => pattern),
      )
      return {
        name: component.name,
        status: component.status,
        props: signatures(component.props),
        models: sorted(component.models),
        events: signatures(component.events),
        slots: signatures(component.slots)
          .map((slot) => {
            const slotName = slot.slice(0, slot.indexOf('('))
            return dynamic.has(slotName) ? slotName : slot
          })
          .sort(),
        exposed: sorted(component.exposed),
        examples: component.examples ?? [],
        role: component.accessibility.role,
        aria: sorted(component.accessibility.aria),
        keyboard: sorted(component.accessibility.keyboard),
        providers: component.setup?.providers ?? [],
        portal: component.setup?.portal ?? 'never',
        host: component.host,
        parts: signatures(component.parts),
        states: signatures(component.states),
        attributes: signatures(component.attributes)
          .map((attribute) => attribute.replace(/=.*$/u, ''))
          .sort(),
        cssProperties: signatures(component.cssProperties),
      }
    }

    it('says what the manifests say about every component', async () => {
      expect(exported[pkg].size).toBeGreaterThan(150)
      for (const name of exported[pkg]) {
        const request = { name, package: pkg, parts: false }
        const styling = await get({ ...request, detail: 'styling' })
        const [component] = styling.families[0]?.components ?? []
        if (component === undefined) throw new Error(`No answer for ${name}`)
        expect(actual(component)).toEqual(expected(name))

        // Compact is the same answer without the styling hooks.
        const { host, parts, states, attributes, cssProperties, ...rest } =
          component
        expect(
          [host, parts, states, attributes, cssProperties].some(Boolean),
        ).toBe(true)
        const compact = await get(request)
        // Only the compact answer says in words that nothing is rendered; the
        // styling answer has the host itself.
        // The themed calendar is the exception: its container takes `class`.
        const silent = pkg === '@ghostvue/themes' && name === 'GhostCalendar'
        const renders =
          (host as { kind?: string } | undefined)?.kind === 'renderless' &&
          !silent
            ? { renders: expect.any(String) as string }
            : {}
        expect(compact.families[0]?.components).toEqual([
          { ...rest, ...renders },
        ])
      }
    })

    it('has every exported part of every family, and names the others', async () => {
      const seen = new Set<string>()
      for (const name of exported[pkg]) {
        const headless = manifests['@ghostvue/vue'].get(name)
        if (headless?.relations?.root !== name) continue
        const names = [name, ...(headless.relations.members ?? [])]
        const has = names.filter((each) => exported[pkg].has(each))
        const lacks = names.filter((each) => !exported[pkg].has(each))
        const [family, ...more] = (await get({ name, package: pkg })).families

        expect(more).toEqual([])
        expect(family).toMatchObject({
          family: headless.relations.family,
          root: name,
          import: `import { ${has.join(', ')} } from '${pkg}'`,
        })
        expect(family?.components.map((each) => each.name)).toEqual(has)
        expect(family?.notExported).toEqual(
          lacks.length > 0 ? { '@ghostvue/vue': lacks } : undefined,
        )
        for (const each of has) seen.add(each)
      }
      // Only parts whose root the package does not export are left.
      for (const name of exported[pkg]) {
        const rootName = manifests['@ghostvue/vue'].get(name)?.relations?.root
        if (rootName !== undefined && exported[pkg].has(rootName))
          expect(seen).toContain(name)
      }
    })

    it('answers ten large families, one request after another', async () => {
      const asked = [
        'GhostDataTable',
        'GhostCommandPalette',
        'GhostDropdownMenu',
        'GhostContextMenu',
        'GhostMenubar',
        'GhostCombobox',
        'GhostDatePicker',
        'GhostDrawer',
        'GhostSelect',
        'GhostDialog',
      ]
      const roots: string[] = []
      let names: readonly string[] | undefined = asked
      while (names !== undefined) {
        const answer: Answer = await get({ names, package: pkg })
        roots.push(...answer.families.map((family) => family.root))
        names = answer.omitted
      }
      expect(roots).toEqual(asked)
    })
  },
)

describe('get_component for a dialog and a select', () => {
  it('has their parts, imports, slots, labels and examples in one answer', async () => {
    const { families, omitted } = await get({
      names: ['GhostDialog', 'GhostSelect'],
      package: '@ghostvue/themes',
    })
    expect(omitted).toBeUndefined()
    expect(families.map(({ components }) => components.length)).toEqual([7, 7])

    const [dialog, select] = families
    const part = (name: string) =>
      [...(dialog?.components ?? []), ...(select?.components ?? [])].find(
        (component) => component.name === name,
      )
    expect(dialog?.import).toMatch(
      /^import \{ GhostDialog, .*GhostDialogTitle.* \} from '@ghostvue\/themes'$/u,
    )
    expect(part('GhostDialogContent')).toMatchObject({
      accessibility: { aria: ['aria-labelledby'] },
      setup: { providers: ['GhostDialog'], portal: 'default' },
      slots: [expect.stringMatching(/^default\(\) \/\/ /u)],
    })
    expect(part('GhostSelect')?.models).toContain('modelValue')
    expect(part('GhostSelect')?.examples?.length).toBeGreaterThan(0)
  })
})

describe('get_component for a ready-made component and its parts', () => {
  it('refers to what a part has in common with its root', async () => {
    const component = async (name: string, more: object = {}) => {
      const { families } = await get({
        name: 'GhostScheduler',
        package: '@ghostvue/vue',
        detail: 'styling',
        ...more,
      })
      return families[0]?.components.find((entry) => entry.name === name)
    }
    const whole = await component('GhostScheduler')
    expect(await component('GhostSchedulerRoot')).toMatchObject({
      props: ['All of GhostScheduler except view'],
    })
    const agenda = await component('GhostSchedulerAgenda')
    expect(agenda).toMatchObject({
      slots: ['All of GhostScheduler except resource'],
    })
    // What is its own stays, with the whole line.
    expect(agenda?.parts).toContainEqual(
      expect.stringMatching(/^agenda \/\/ The named role="region"/u),
    )
    const [reference = ''] = agenda?.parts ?? []
    const names = reference
      .replace('Same as in GhostScheduler: ', '')
      .split(', ')
    expect(names).toContain('day-heading')
    for (const name of names) {
      expect(whole?.parts).toContainEqual(
        expect.stringMatching(new RegExp(`^${name} // `, 'u')),
      )
    }

    // Asked for alone, a part has every line itself.
    const { families } = await get({
      name: 'GhostSchedulerAgenda',
      package: '@ghostvue/vue',
    })
    expect(families[0]?.components[0]?.slots).toHaveLength(4)
  })
})

describe('get_component stylesheets', () => {
  it('are the recorded ones for every themed family and opt-in recipe', async () => {
    const { palettes, recipes } = await readThemeStylesheets(root)
    const order = recipes.map(({ specifier }) => specifier)

    for (const pkg of ['@ghostvue/vue', '@ghostvue/themes'] as const) {
      for (const name of exported[pkg]) {
        const [family] = (await get({ name, package: pkg })).families
        const all = recipes.filter(
          (recipe) =>
            recipe.family === family?.family && recipe.partOf === undefined,
        )
        const inDefault = all.filter((recipe) => recipe.includedInDefault)
        // `gantt-all.css` takes the place of `gantt.css`.
        const own = inDefault.length > 0 ? inDefault : all.slice(0, 1)
        const optIn = own.some((recipe) => !recipe.includedInDefault)
        if (pkg === '@ghostvue/vue' && !optIn) {
          expect(family?.styles, name).toBeUndefined()
          continue
        }
        expect(family?.styles, name).toMatchObject({
          includedInDefault: !optIn,
          scope: optIn ? 'host' : 'self',
          palettes,
        })
        const [base, ...imports] = (family?.styles?.imports ?? []).map(
          ({ specifier }) => specifier,
        )
        expect(base).toBe('@ghostvue/themes/base.css')
        expect(imports).toEqual(
          order.filter((specifier) =>
            own.some(
              (recipe) =>
                recipe.specifier === specifier ||
                recipe.requires.some(
                  (required) => required.specifier === specifier,
                ),
            ),
          ),
        )
      }
    }
  })

  it('leave out a recipe for another look of a component in default.css', async () => {
    const [progress] = (
      await get({ name: 'GhostProgress', package: '@ghostvue/themes' })
    ).families
    expect(progress?.styles).toMatchObject({
      includedInDefault: true,
      imports: [
        { specifier: '@ghostvue/themes/base.css' },
        { specifier: '@ghostvue/themes/recipes/progress.css' },
      ],
    })
    expect(progress?.components[0]?.slots).toEqual([
      expect.stringContaining('recipes/progress-ring.css'),
    ])
    const [headless] = (
      await get({ name: 'GhostProgress', package: '@ghostvue/vue' })
    ).families
    expect(headless?.styles).toBeUndefined()
  })

  it('say when a link needs the button recipe', async () => {
    const [link] = (await get({ name: 'link', package: '@ghostvue/themes' }))
      .families
    expect(link?.styles?.imports).toEqual([
      { specifier: '@ghostvue/themes/base.css' },
      {
        specifier: '@ghostvue/themes/recipes/button.css',
        when: 'appearance="button"',
      },
      { specifier: '@ghostvue/themes/recipes/link.css' },
    ])
  })
})
