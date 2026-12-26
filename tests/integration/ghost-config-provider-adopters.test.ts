import {
  CalendarDate,
  CalendarDateTime,
  parseZonedDateTime,
  Time,
} from '@internationalized/date'
import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  defineComponent,
  h,
  nextTick,
  ref,
  type Component,
  type VNode,
} from 'vue'

import * as themes from '../../packages/themes/src/index'
import * as headless from '../../packages/vue/src/index'
import {
  scans,
  severitySeries,
} from '../../packages/vue/test-fixtures/bar-chart-findings'
import {
  teamSeries,
  weeks,
} from '../../packages/vue/test-fixtures/line-chart-weekly-closures'

/*
 * Every component that reads a GhostConfigProvider field, headless and themed
 * (docs/components/config-provider-spec.md). A themed wrapper that passes its
 * own default would hide the provider, which only its own row can show.
 */

type Props = Record<string, unknown>
type Library = Record<string, unknown>
type Children = () => VNode[]

const { GhostConfigProvider } = headless

/** Components without a themed wrapper are tested once, in the headless row. */
const layers: [string, Library][] = [
  ['headless', headless],
  ['themed', themes],
]

function part(library: Library, name: string): Component {
  const component = library[name]
  if (!component) throw new Error(`Missing ${name}`)
  return component as Component
}

const mounted: ReturnType<typeof mount>[] = []

function show(children: Children) {
  const wrapper = mount(
    defineComponent({ setup: () => () => h('main', children()) }),
    { attachTo: document.body },
  )
  mounted.push(wrapper)
  return wrapper
}

afterEach(() => {
  for (const wrapper of mounted.splice(0)) wrapper.unmount()
  document.body.innerHTML = ''
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

// --- locale ------------------------------------------------------------------

const june = (day: number) => new CalendarDate(2024, 6, day)
const chicago = (local: string) =>
  parseZonedDateTime(`2027-06-08T${local}-05:00[America/Chicago]`)

interface LocaleAdopter {
  render: (library: Library, props: Props) => VNode
  read: () => string | null | undefined
  /** Text for each locale. The last one is the built-in default's text. */
  german: string
  french: string
  fallback: string
  /** No wrapper in `@ghostvue/themes`; its recipe styles the headless parts. */
  headlessOnly?: boolean
}

const bodyText = () => document.body.textContent

/** Scales a fixture up, so its text has a group separator. */
function inThousands<T extends { values: readonly { value: number }[] }>(
  series: readonly T[],
) {
  return series.map((entry) => ({
    ...entry,
    values: entry.values.map((item) => ({ ...item, value: item.value * 1000 })),
  }))
}

const localeAdopters: Record<string, LocaleAdopter> = {
  GhostCalendar: {
    render: (library, props) =>
      h(
        part(library, 'GhostCalendar'),
        { defaultVisibleMonth: june(1), today: june(3), ...props },
        () => [
          h(part(library, 'GhostCalendarHeading')),
          h(part(library, 'GhostCalendarGrid')),
        ],
      ),
    read: bodyText,
    german: 'Juni 2024',
    french: 'juin 2024',
    fallback: 'June 2024',
  },
  GhostDatePicker: {
    render: (library, props) =>
      h(
        part(library, 'GhostDatePicker'),
        { defaultValue: june(14), ...props },
        () => [h(part(library, 'GhostDatePickerTrigger'))],
      ),
    read: () => document.querySelector('button')?.getAttribute('aria-label'),
    german: '14. Juni 2024',
    french: '14 juin 2024',
    fallback: 'June 14, 2024',
  },
  GhostTimePicker: {
    render: (library, props) =>
      h(
        part(library, 'GhostTimePicker'),
        { defaultValue: new Time(14, 30), ...props },
        () => [
          h(part(library, 'GhostTimePickerInput'), { 'aria-label': 'Start' }),
        ],
      ),
    read: () => document.querySelector('input')?.value,
    // Both write the same time, so only the fallback tells them apart.
    german: '14:30',
    french: '14:30',
    fallback: '2:30 PM',
  },
  GhostDateTimePicker: {
    render: (library, props) =>
      h(
        part(library, 'GhostDateTimePicker'),
        { defaultValue: new CalendarDateTime(2024, 6, 14, 14, 30), ...props },
        () => [
          h(part(library, 'GhostDatePickerTrigger')),
          h(part(library, 'GhostTimePickerInput'), { 'aria-label': 'Time' }),
        ],
      ),
    read: () => document.querySelector('button')?.getAttribute('aria-label'),
    german: '14. Juni 2024',
    french: '14 juin 2024',
    fallback: 'June 14, 2024',
  },
  GhostNumberInput: {
    render: (library, props) =>
      h(part(library, 'GhostNumberInput'), { defaultValue: 1234.5, ...props }),
    read: () => document.querySelector('input')?.value,
    german: '1.234,5',
    french: '1\u202f234,5',
    // The runtime's own locale, which the test environment runs in English.
    fallback: '1,234.5',
  },
  GhostBarChart: {
    render: (library, props) =>
      h(part(library, 'GhostBarChart'), {
        label: 'Findings by severity',
        series: inThousands(severitySeries()),
        points: scans,
        ...props,
      }),
    read: bodyText,
    german: '10.000',
    french: '10\u202f000',
    fallback: '10,000',
    headlessOnly: true,
  },
  GhostLineChart: {
    render: (library, props) =>
      h(part(library, 'GhostLineChart'), {
        label: 'Weekly closures',
        series: inThousands(teamSeries()),
        points: weeks,
        ...props,
      }),
    read: bodyText,
    german: '10.000',
    french: '10\u202f000',
    fallback: '10,000',
    headlessOnly: true,
  },
  GhostBulletChart: {
    render: (library, props) =>
      h(part(library, 'GhostBulletChart'), {
        label: 'Budget used',
        segments: [{ key: 'used', label: 'Used', value: 6000 }],
        max: 10_000,
        ...props,
      }),
    read: bodyText,
    german: '6.000',
    french: '6\u202f000',
    fallback: '6,000',
    headlessOnly: true,
  },
  GhostPieChart: {
    render: (library, props) =>
      h(part(library, 'GhostPieChart'), {
        label: 'Open findings',
        slices: [
          { key: 'high', label: 'High', value: 6000 },
          { key: 'low', label: 'Low', value: 2000 },
        ],
        ...props,
      }),
    read: bodyText,
    german: '6.000',
    french: '6\u202f000',
    fallback: '6,000',
    headlessOnly: true,
  },
  GhostSparkline: {
    render: (library, props) =>
      h(part(library, 'GhostSparkline'), {
        label: 'Requests',
        values: [4000, 6000],
        ...props,
      }),
    read: () =>
      document.querySelector('[role="img"]')?.getAttribute('aria-label'),
    german: '6.000',
    french: '6\u202f000',
    fallback: '6,000',
    headlessOnly: true,
  },
  GhostGantt: {
    render: (library, props) =>
      h(part(library, 'GhostGantt'), {
        'aria-label': 'Release plan',
        range: { start: june(1), finish: june(30) },
        today: june(4),
        tasks: [
          {
            id: 'design',
            title: 'Design',
            schedule: { kind: 'span', start: june(1), finish: june(3) },
          },
        ],
        ...props,
      }),
    read: bodyText,
    german: 'Juni 2024',
    french: 'juin 2024',
    fallback: 'June 2024',
    headlessOnly: true,
  },
  GhostComboChart: {
    render: (library, props) =>
      h(part(library, 'GhostComboChart'), {
        label: 'Sales and plan',
        points: [{ key: 'may', label: 'May' }],
        bars: [
          {
            key: 'sales',
            label: 'Sales',
            values: [{ pointKey: 'may', value: 6000 }],
          },
        ],
        lines: [
          {
            key: 'plan',
            label: 'Plan',
            values: [{ pointKey: 'may', value: 5000 }],
          },
        ],
        valuesTable: 'visible',
        ...props,
      }),
    read: bodyText,
    german: '6.000',
    french: '6\u202f000',
    fallback: '6,000',
    headlessOnly: true,
  },
  GhostHeatmap: {
    render: (library, props) =>
      h(part(library, 'GhostHeatmap'), {
        label: 'Sales by city',
        points: [{ key: 'may', label: 'May' }],
        series: [
          {
            key: 'rome',
            label: 'Rome',
            values: [{ pointKey: 'may', value: 6000 }],
          },
        ],
        ...props,
      }),
    read: bodyText,
    german: '6.000',
    french: '6\u202f000',
    fallback: '6,000',
    headlessOnly: true,
  },
  GhostScatterChart: {
    render: (library, props) =>
      h(part(library, 'GhostScatterChart'), {
        label: 'Findings by age',
        xLabel: 'Age',
        yLabel: 'Risk',
        series: [
          {
            key: 'open',
            label: 'Open',
            points: [{ key: 'one', label: 'One', x: 1, y: 6000 }],
          },
        ],
        valuesTable: 'visible',
        ...props,
      }),
    read: bodyText,
    german: '6.000',
    french: '6\u202f000',
    fallback: '6,000',
    headlessOnly: true,
  },
  GhostScheduler: {
    render: (library, props) =>
      h(part(library, 'GhostScheduler'), {
        'aria-label': 'Workshop day',
        timeZone: 'America/Chicago',
        view: 'agenda',
        range: {
          start: chicago('00:00'),
          end: chicago('00:00').add({ days: 1 }),
        },
        events: [
          {
            id: 'workshop',
            title: 'Workshop',
            start: chicago('09:00'),
            end: chicago('10:00'),
          },
        ],
        ...props,
      }),
    read: bodyText,
    german: 'Juni',
    french: 'juin',
    fallback: 'June',
    headlessOnly: true,
  },
}

describe.each(layers)('locale, %s', (layer, library) => {
  const adopters = Object.entries(localeAdopters).filter(
    ([, adopter]) => layer === 'headless' || !adopter.headlessOnly,
  )

  it.each(adopters)('%s: own prop, provider, default', async (_name, row) => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const own = ref<Props>({})
    const provider = ref<Props>({ locale: 'de-DE' })
    show(() => [
      h(GhostConfigProvider, provider.value, () => [
        row.render(library, own.value),
      ]),
    ])
    await nextTick()
    expect(row.read()).toContain(row.german)

    own.value = { locale: undefined }
    await nextTick()
    expect(row.read()).toContain(row.german)

    own.value = { locale: 'fr-FR' }
    await nextTick()
    expect(row.read()).toContain(row.french)

    own.value = {}
    provider.value = {}
    await nextTick()
    expect(row.read()).toContain(row.fallback)
  })

  it.each(adopters)('%s: default without a provider', async (_name, row) => {
    show(() => [row.render(library, {})])
    await nextTick()
    expect(row.read()).toContain(row.fallback)
  })
})

// --- portalTo and dir --------------------------------------------------------

/** Renders an open family whose content has `data-testid="surface"`. */
type Surface = (library: Library, content: Props) => VNode

const family =
  (name: string, rootProps: Props = {}): Surface =>
  (library, content) =>
    h(part(library, name), { defaultOpen: true, ...rootProps }, () => [
      h(
        part(library, `${name}Content`),
        { 'data-testid': 'surface', 'aria-label': 'Surface', ...content },
        () => 'Body',
      ),
    ])

const surfaces: Record<string, Surface> = {
  GhostDialogContent: family('GhostDialog'),
  GhostDrawerContent: family('GhostDrawer'),
  GhostCommandPaletteContent: family('GhostCommandPalette'),
  GhostPopoverContent: family('GhostPopover'),
  GhostHoverCardContent: family('GhostHoverCard'),
  GhostTooltipContent: family('GhostTooltip'),
  GhostDropdownMenuContent: family('GhostDropdownMenu'),
  GhostContextMenuContent: family('GhostContextMenu'),
  GhostSelectContent: family('GhostSelect'),
  GhostComboboxContent: family('GhostCombobox'),
  GhostDatePickerContent: family('GhostDatePicker'),
  GhostColorPickerContent: family('GhostColorPicker'),
  GhostTreeSelectContent: family('GhostTreeSelect', { items: [] }),
  // The list opens at a caret behind a trigger character.
  GhostMentionContent: (library, content) =>
    h(part(library, 'GhostMention'), { defaultValue: '@' }, () => [
      h(part(library, 'GhostMentionInput'), {
        'aria-label': 'Note',
        onVnodeMounted: () => {
          const field = document.querySelector('textarea')
          field?.focus()
          field?.setSelectionRange(1, 1)
          document.dispatchEvent(new Event('selectionchange'))
        },
      }),
      h(
        part(library, 'GhostMentionContent'),
        { 'data-testid': 'surface', ...content },
        () => 'Body',
      ),
    ]),
  GhostTimePickerContent: family('GhostTimePicker'),
  GhostMenubarContent: (library, content) =>
    h(part(library, 'GhostMenubar'), { 'aria-label': 'Editor' }, () => [
      h(part(library, 'GhostMenubarMenu'), { defaultOpen: true }, () => [
        h(part(library, 'GhostMenubarTrigger'), null, () => 'File'),
        h(
          part(library, 'GhostMenubarContent'),
          { 'data-testid': 'surface', ...content },
          () => 'Body',
        ),
      ]),
    ]),
  GhostToastViewport: (library, content) =>
    h(part(library, 'GhostToastProvider'), null, () => [
      h(part(library, 'GhostToastViewport'), {
        'data-testid': 'surface',
        ...content,
      }),
    ]),
}

/** Backdrops, which carry no text and so no direction, and an opt-in portal. */
const backdrops: Record<string, Surface> = Object.fromEntries(
  ['GhostDialog', 'GhostDrawer', 'GhostCommandPalette'].map((name) => [
    `${name}Overlay`,
    (library, props) =>
      h(part(library, name), { defaultOpen: true }, () => [
        h(part(library, `${name}Overlay`), {
          'data-testid': 'surface',
          ...props,
        }),
      ]),
  ]),
)

const submenu: Surface = (library, content) =>
  h(part(library, 'GhostDropdownMenu'), { defaultOpen: true }, () => [
    h(part(library, 'GhostDropdownMenuContent'), { portal: false }, () => [
      h(part(library, 'GhostSubmenu'), { defaultOpen: true }, () => [
        h(part(library, 'GhostSubmenuTrigger'), null, () => 'Share'),
        h(
          part(library, 'GhostSubmenuContent'),
          { portal: true, 'data-testid': 'surface', ...content },
          () => 'Body',
        ),
      ]),
    ]),
  ])

const alertDialog: Surface = (library, content) =>
  h(part(library, 'GhostAlertDialog'), {
    'data-testid': 'surface',
    defaultOpen: true,
    title: 'Delete project?',
    description: 'This cannot be undone.',
    confirmLabel: 'Delete',
    action: () => undefined,
    ...content,
  })

const tour: Surface = (library, content) =>
  h(part(library, 'GhostTour'), {
    'data-testid': 'surface',
    defaultOpen: true,
    steps: [{ value: 'a', title: 'Search', description: 'Find it.' }],
    ...content,
  })

/** Narrow viewport, where the panel is a drawer. */
const shell: Surface = (library, content) =>
  h(part(library, 'GhostNavigationShell'), { open: true }, () => [
    h(part(library, 'GhostNavigationShellPanel'), {
      'data-testid': 'surface',
      ...content,
    }),
  ])

function surface(): HTMLElement {
  const element = document.querySelector<HTMLElement>('[data-testid="surface"]')
  if (!element) throw new Error('The surface is not open')
  return element
}

/** Nearest container the test knows, whatever wrappers a theme adds. */
function place(): string | undefined {
  const container = surface().closest('#provided, #own, main, body')
  return container?.getAttribute('id') ?? container?.tagName.toLowerCase()
}

/** Layout, presence and the portal of an open drawer each take a flush. */
async function settle() {
  for (let flush = 0; flush < 5; flush += 1) await nextTick()
}

function addTargets() {
  document.body.innerHTML = '<div id="provided"></div><div id="own"></div>'
}

describe.each(layers)('teleported surfaces, %s', (_layer, library) => {
  const rows = Object.entries(surfaces)
  const placed = [
    ...rows,
    ...Object.entries(backdrops),
    ...Object.entries({
      GhostAlertDialog: alertDialog,
      GhostSubmenuContent: submenu,
      GhostNavigationShellPanel: shell,
      GhostTour: tour,
    }),
  ]

  beforeEach(() => {
    vi.stubGlobal('matchMedia', () => ({
      matches: false,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }))
  })

  it.each(placed)(
    '%s mounts where the provider says',
    async (_name, render) => {
      addTargets()
      show(() => [
        h(GhostConfigProvider, { portalTo: '#provided' }, () => [
          render(library, {}),
        ]),
      ])
      await settle()
      expect(place()).toBe('provided')
    },
  )

  it.each(rows)('%s mounts in body without one', async (_name, render) => {
    show(() => [render(library, {})])
    await settle()
    expect(place()).toBe('body')
    expect(surface().hasAttribute('dir')).toBe(false)
  })

  it.each(placed)(
    '%s lets its own portalTo win, also null',
    async (_name, render) => {
      addTargets()
      const own = ref<Props>({ portalTo: undefined })
      show(() => [
        h(GhostConfigProvider, { portalTo: '#provided' }, () => [
          render(library, own.value),
        ]),
      ])
      await settle()
      expect(place()).toBe('provided')
      own.value = { portalTo: '#own' }
      await settle()
      expect(place()).toBe('own')
      own.value = { portalTo: null }
      await settle()
      expect(place()).toBe('main')
    },
  )

  it.each(rows)(
    '%s carries the direction only when it leaves its place',
    async (_name, render) => {
      const own = ref<Props>({})
      show(() => [
        h(GhostConfigProvider, { dir: 'rtl' }, () => [
          render(library, own.value),
        ]),
      ])
      await settle()
      expect(surface().getAttribute('dir')).toBe('rtl')
      own.value = { dir: 'ltr' }
      await settle()
      expect(surface().getAttribute('dir')).toBe('ltr')
      own.value = { portal: false }
      await settle()
      expect(surface().hasAttribute('dir')).toBe(false)
    },
  )

  // Keys and placement follow the direction the reader sees on the parent menu,
  // not the one around its trigger.
  it.each([
    ['GhostDropdownMenu', 'rtl', 'ltr', 'ArrowLeft'],
    ['GhostDropdownMenu', 'ltr', 'rtl', 'ArrowRight'],
    ['GhostContextMenu', 'rtl', 'ltr', 'ArrowLeft'],
    ['GhostMenubarMenu', 'rtl', 'ltr', 'ArrowLeft'],
  ] as const)(
    '%s in %s opens its submenu that way from a trigger in %s',
    async (name, provided, around, key) => {
      const menu = h(part(library, name), { defaultOpen: true }, () => [
        h(
          part(library, `${name.replace('MenubarMenu', 'Menubar')}Trigger`),
          () => 'Edit',
        ),
        h(
          part(library, `${name.replace('MenubarMenu', 'Menubar')}Content`),
          () =>
            h(part(library, 'GhostSubmenu'), null, () => [
              h(
                part(library, 'GhostSubmenuTrigger'),
                { 'data-testid': 'branch' },
                () => 'Share',
              ),
              h(
                part(library, 'GhostSubmenuContent'),
                { 'data-testid': 'surface' },
                () => 'Body',
              ),
            ]),
        ),
      ])
      show(() => [
        h(GhostConfigProvider, { dir: provided }, () => [
          h('div', { dir: around }, [
            name === 'GhostMenubarMenu'
              ? h(
                  part(library, 'GhostMenubar'),
                  { 'aria-label': 'Edit' },
                  () => menu,
                )
              : menu,
          ]),
        ]),
      ])
      await settle()
      const branch = document.querySelector<HTMLElement>(
        '[data-testid="branch"]',
      )
      branch?.focus()
      branch?.dispatchEvent(
        new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
      )
      await settle()
      expect(branch?.getAttribute('aria-expanded')).toBe('true')
      expect(surface().getAttribute('dir')).toBe(provided)
    },
  )
})
