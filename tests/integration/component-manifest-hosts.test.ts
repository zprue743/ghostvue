import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import {
  createApp,
  defineComponent,
  h,
  onMounted,
  type Component,
  type FunctionalComponent,
  type VNode,
  type VNodeChild,
} from 'vue'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import * as themed from '../../packages/themes/src/components'
import * as headless from '../../packages/vue/src/index'
import GhostSegmentedControlIndicator from '../../packages/vue/src/GhostSegmentedControlIndicator.vue'
import {
  headlessComponents,
  hostViolations,
  observeHosts,
  type HostObservation,
  type HostRecord,
} from '../support/component-hosts'
import { stubObjectUrls } from '../support/object-urls'

interface BehaviorManifest {
  name: string
  package: string
  props: { name: string; type: string; default?: unknown }[]
  relations?: { wraps?: { name: string } }
  host?: HostRecord
  setup?: { providers: { names: string[]; required: boolean }[] }
}

const {
  GhostCitation,
  GhostCombobox,
  GhostComboboxTrigger,
  GhostContextMenuGroup,
  GhostEditable,
  GhostMenubarGroup,
  GhostMention,
  GhostMentionContent,
  GhostMentionEmpty,
  GhostMentionInput,
  GhostMentionOption,
  GhostPromptComposer,
  GhostPromptComposerStop,
  GhostSegmentedControl,
  GhostHoverCard,
  GhostHoverCardContent,
  GhostSelect,
  GhostSelectGroup,
  GhostSelectLabel,
  GhostTooltip,
  GhostTooltipContent,
} = headless

const render =
  (content: () => VNodeChild): FunctionalComponent =>
  () =>
    content()

/** Its list opens at a caret behind a trigger character. */
const openMention = (content: () => VNodeChild) =>
  render(() =>
    h(GhostMention, { defaultValue: '@' }, () => [
      h(GhostMentionInput, {
        onVnodeMounted: ({ component }: VNode) => {
          const field = component?.subTree.el as HTMLTextAreaElement
          field.focus()
          field.setSelectionRange(1, 1)
          document.dispatchEvent(new Event('selectionchange'))
        },
      }),
      h(GhostMentionContent, null, content),
    ]),
  )

/** Parts that no example renders, renders in every place, or only after a delay. */
const partMounts: Record<string, Component> = {
  'citation without a destination': render(() => [
    h(GhostCitation, { index: 1, href: '' }),
    h(themed.GhostCitation, { index: 1, href: '' }),
  ]),
  'combobox trigger': render(() =>
    h(GhostCombobox, null, () => h(GhostComboboxTrigger)),
  ),
  'context menu group': render(() => h(GhostContextMenuGroup)),
  'editable while editing': render(() => [
    h(GhostEditable, { label: 'Title', defaultEditing: true }),
    h(themed.GhostEditable, { label: 'Title', defaultEditing: true }),
  ]),
  'menubar group': render(() => h(GhostMenubarGroup)),
  'mention option': openMention(() =>
    h(GhostMentionOption, { value: 'a', textValue: 'a' }),
  ),
  'mention empty': openMention(() => h(GhostMentionEmpty)),
  'prompt composer stop button': render(() =>
    h(GhostPromptComposer, { busy: true }, () => h(GhostPromptComposerStop)),
  ),
  'gantt editor': render(() =>
    h(
      headless.GhostGanttRoot,
      {
        'aria-label': 'Plan',
        tasks: [
          {
            id: 'a',
            title: 'Review',
            schedule: {
              kind: 'milestone',
              date: new headless.CalendarDate(2027, 6, 7),
            },
            editable: true,
          },
        ],
        range: {
          start: new headless.CalendarDate(2027, 6, 1),
          finish: new headless.CalendarDate(2027, 6, 10),
        },
        requestChange: () => ({ status: 'canceled' }),
      },
      () => [
        h(headless.GhostGanttView, () => h(headless.GhostGanttTable)),
        h(headless.GhostGanttEditor),
        h(
          defineComponent(() => {
            const { openEditor } = headless.useGhostGantt()
            onMounted(() => openEditor('a'))
            return () => null
          }),
        ),
      ],
    ),
  ),
  'scheduler editor': render(() =>
    h(
      // Generic components do not fit the types of `h`.
      headless.GhostSchedulerRoot as Component,
      {
        'aria-label': 'Day',
        events: [
          {
            id: 'a',
            title: 'Review',
            start: headless.parseZonedDateTime('2027-06-07T09:00[UTC]'),
            end: headless.parseZonedDateTime('2027-06-07T10:00[UTC]'),
            editable: true,
          },
        ],
        timeZone: 'UTC',
        range: {
          start: headless.parseZonedDateTime('2027-06-07T00:00[UTC]'),
          end: headless.parseZonedDateTime('2027-06-08T00:00[UTC]'),
        },
        requestReschedule: () => ({ status: 'canceled' }),
        onVnodeMounted: ({ component }: VNode) => {
          const root = component?.exposed as headless.SchedulerExposed
          void root.openReschedule('a')
        },
      },
      () => [
        h(headless.GhostSchedulerTimeline as Component),
        h(headless.GhostSchedulerEditor),
      ],
    ),
  ),
  'segmented control indicator': render(() =>
    h(GhostSegmentedControl, { 'aria-label': 'View' }, () =>
      h(GhostSegmentedControlIndicator),
    ),
  ),
  'select group and label': render(() =>
    h(GhostSelect, null, () =>
      h(GhostSelectGroup, null, () => h(GhostSelectLabel)),
    ),
  ),
  'hover card content': render(() =>
    h(GhostHoverCard, { defaultOpen: true }, () => h(GhostHoverCardContent)),
  ),
  'tag outside a group': render(() => h(themed.GhostTag)),
  tour: render(() =>
    h(headless.GhostTour, {
      defaultOpen: true,
      steps: [{ value: 'a', title: 'Search', description: 'Finds projects.' }],
    }),
  ),
  'tooltip content': render(() =>
    h(GhostTooltip, { defaultOpen: true }, () => h(GhostTooltipContent)),
  ),
  'data table': render(() =>
    h(
      themed.GhostDataTable,
      { columns: [{ id: 'name' }], data: [], getRowId: String },
      () => h(themed.GhostDataTableTable, { 'aria-label': 'People' }),
    ),
  ),
}

/**
 * A manifest names one part for native attributes: the one of the default view.
 * Parts that take them in another view of the same component.
 */
const otherViews: Partial<Record<string, readonly string[]>> = {
  GhostScheduler: ['agenda'],
  GhostSchedulerRoot: ['agenda'],
}

const manifests = ['vue', 'themes'].flatMap((directory) => {
  const folder = join(process.cwd(), 'packages', directory, 'manifests')
  return readdirSync(folder)
    .filter((file) => file.endsWith('.manifest.json'))
    .map(
      (file) =>
        JSON.parse(
          readFileSync(join(folder, file), 'utf8'),
        ) as BehaviorManifest,
    )
})
let observed: Map<string, HostObservation[]>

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
  // Components without an element warn that they drop the probe.
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
  observed = await observeHosts(partMounts)
  warn.mockRestore()
  // Mounts every example: 35 to 50 seconds on CI, more on a slow runner.
}, 180_000)

afterAll(() => {
  vi.unstubAllGlobals()
})

const headlessManifest = (name: string | undefined) =>
  manifests.find(
    (manifest) =>
      manifest.package === '@ghostvue/vue' && manifest.name === name,
  )

describe('host records', () => {
  it('match what every component renders', () => {
    const violations = manifests.flatMap((manifest) => {
      const key = `${manifest.package}:${manifest.name}`
      // The themes package exports some headless roots unchanged.
      const isHeadless =
        (themed as Record<string, unknown>)[manifest.name] ===
        headlessComponents[manifest.name]
      const observations = observed.get(
        isHeadless ? `@ghostvue/vue:${manifest.name}` : key,
      )
      if (!observations) return [`${key} is not rendered`]
      // A themed manifest inherits what it does not record. Until its
      // specification is approved it has no relations, only the same name.
      const wrapped = manifest.relations?.wraps?.name ?? manifest.name
      const host = manifest.host ?? headlessManifest(wrapped)?.host
      if (!host) return [`${key} records no host`]
      const inherited = manifest.host
        ? []
        : (observed.get(`@ghostvue/vue:${wrapped}`) ?? [])
      const parts = otherViews[manifest.name] ?? []
      const all = [...observations, ...inherited].map((observation) =>
        parts.includes(String(observation.part))
          ? { ...observation, part: host.attributesPart }
          : observation,
      )
      return hostViolations(host, all).map((violation) => `${key} ${violation}`)
    })
    expect(violations).toEqual([])
  })

  it('call a component polymorphic when its as prop replaces the element', () => {
    const violations = manifests.flatMap((manifest) => {
      const as = manifest.props.find((prop) => prop.name === 'as')
      const host = manifest.host
      if (!host || host.kind === 'dynamic') return []
      // GhostScrollArea has the prop, but accepts one element only.
      const replaces = as !== undefined && !/^'[^']+'$/.test(as.type)
      if ((host.kind === 'polymorphic') !== replaces)
        return [`${manifest.name} is ${host.kind}`]
      return as?.default !== undefined && as.default !== host.element
        ? [`${manifest.name} defaults to ${JSON.stringify(as.default)}`]
        : []
    })
    expect(violations).toEqual([])
  })

  it.each<[string, HostRecord, RegExp]>([
    [
      'GhostKbd',
      { kind: 'native', element: 'span' },
      /renders <kbd> in .*, not <span>/,
    ],
    [
      'GhostTagsInput',
      { kind: 'native', element: 'div' },
      /on the part "input".*not on the root element/,
    ],
    [
      'GhostTagsInput',
      { kind: 'native', element: 'div', attributesPart: 'root' },
      /on the part "input".*not on the part "root"/,
    ],
    ['GhostKbd', { kind: 'renderless' }, /<kbd>.*not renderless/],
    ['GhostKbd', { kind: 'dynamic' }, /one element only/],
    [
      'GhostDialog',
      { kind: 'native', element: 'div' },
      /no element that takes native attributes/,
    ],
  ])('report a wrong record for %s: %o', (name, host, message) => {
    const violations = hostViolations(
      host,
      observed.get(`@ghostvue/vue:${name}`) ?? [],
    )
    expect(violations.join('\n')).toMatch(message)
  })
})

/** The error a component throws without any ancestor, if it throws one. */
function missingProviderError(name: string): string | undefined {
  const component = headlessComponents[name] as Component
  const errors: string[] = []
  const app = createApp({ render: () => h(component) })
  // Required props are missing too, which is not what this looks at.
  app.config.warnHandler = () => undefined
  app.config.errorHandler = (error) => errors.push(String(error))
  try {
    app.mount(document.createElement('div'))
  } catch (error) {
    errors.push(String(error))
  }
  app.unmount()
  return errors.find((error) => error.includes(' must be used inside '))
}

function providerViolations(manifest: BehaviorManifest): string[] {
  const required = (manifest.setup?.providers ?? []).filter(
    (provider) => provider.required,
  )
  const error = missingProviderError(manifest.name)
  if (required.length === 0)
    return error ? [`${manifest.name} records no provider: ${error}`] : []
  if (!error) return [`${manifest.name} mounts without its required provider`]
  // A submenu accepts several menus, so its message names none of them.
  const named = /must be used inside (Ghost\w+)/.exec(error)?.[1]
  return !named || required.some(({ names }) => names.includes(named))
    ? []
    : [`${manifest.name} does not record ${named}`]
}

describe('setup records', () => {
  it('list the ancestors a component cannot mount without', () => {
    expect(
      manifests
        .filter((manifest) => manifest.package === '@ghostvue/vue')
        .flatMap(providerViolations),
    ).toEqual([])
  })

  it('report a missing, a wrong and an unneeded provider', () => {
    const provider = (name: string) => ({
      setup: { providers: [{ names: [name], required: true }] },
    })
    const manifest = { package: '@ghostvue/vue', props: [] }
    expect(providerViolations({ ...manifest, name: 'GhostTabsList' })).toEqual([
      expect.stringContaining('GhostTabsList records no provider'),
    ])
    expect(
      providerViolations({
        ...manifest,
        name: 'GhostTabsList',
        ...provider('GhostDialog'),
      }),
    ).toEqual(['GhostTabsList does not record GhostTabs'])
    expect(
      providerViolations({
        ...manifest,
        name: 'GhostKbd',
        ...provider('GhostTabs'),
      }),
    ).toEqual(['GhostKbd mounts without its required provider'])
  })
})
