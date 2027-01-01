import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { CalendarDate, parseZonedDateTime } from '@internationalized/date'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  defineComponent,
  h,
  nextTick,
  onMounted,
  ref,
  shallowRef,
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
 * The `messages` field of GhostConfigProvider in every family that has one,
 * headless and themed (docs/components/config-provider-spec.md).
 */

type Props = Record<string, unknown>
type Library = Record<string, unknown>
type Family = keyof headless.GhostConfigMessages

const { GhostConfigProvider, GhostSelect } = headless

const layers: [string, Library][] = [
  ['headless', headless],
  ['themed', themes],
]

const mounted: ReturnType<typeof mount>[] = []

function show(children: () => VNode[]) {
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
})

interface Row {
  /** Renders one part of the family; the root gets `props`. */
  render: (part: (name: string) => Component, props: Props) => VNode
  /** One member of the family that the fixture shows. */
  member: string
  /** The member is a function that returns the text. */
  callable?: boolean
  fallback: string
  /** Makes the family show the member, when it is not there from the start. */
  act?: () => Promise<void>
  /** No wrapper in `@ghostvue/themes`; its recipe styles the headless parts. */
  headlessOnly?: boolean
}

const chicago = (local: string) =>
  parseZonedDateTime(`2027-06-08T${local}-05:00[America/Chicago]`)

/** Selects rows 1 to 3 as a range, from any selection. */
async function selectRowRange(): Promise<void> {
  const click = async (index: number, shiftKey = false) => {
    const boxes = document.querySelectorAll('tbody input')
    boxes[index]?.dispatchEvent(
      new MouseEvent('click', { bubbles: true, shiftKey }),
    )
    await nextTick()
    await nextTick()
  }
  const first = document.querySelector<HTMLInputElement>('tbody input')
  if (first?.checked) {
    await click(0)
    await click(2, true)
  }
  await click(0)
  await click(2, true)
}

const OpenedOnMount = defineComponent({
  inheritAttrs: false,
  props: { bar: { type: Object, required: true } },
  setup(props, { attrs }) {
    const open = ref(false)
    onMounted(() => {
      open.value = true
    })
    return () =>
      h(props.bar, { label: 'Actions', open: open.value, ...attrs }, () =>
        h('button', 'Delete'),
      )
  },
})

/** Cell ranges are a composable, so their texts have no component of their own. */
const GridWithRanges = defineComponent({
  props: { messages: { type: Object, default: undefined } },
  setup(props) {
    const ranges = headless.useGhostDataGridRanges({
      messages: () => props.messages,
    })
    return () => [
      h(headless.GhostDataGrid<{ id: string }>, {
        'aria-label': 'Invoices',
        columns: [{ id: 'id', header: 'Invoice', accessorKey: 'id' }],
        data: [{ id: 'a' }],
        getRowId: (row: { id: string }) => row.id,
        ranges,
      }),
      h('button', { id: 'paste', onClick: () => ranges.pasteText('b') }),
    ]
  },
})

const rows: Record<Family, Row> = {
  alertDialog: {
    render: (part, props) =>
      h(part('GhostAlertDialog'), {
        defaultOpen: true,
        title: 'Delete project?',
        description: 'This cannot be undone.',
        confirmLabel: 'Delete',
        action: () => undefined,
        ...props,
      }),
    member: 'cancel',
    fallback: 'Cancel',
  },
  avatarGroup: {
    render: (part, props) =>
      h(part('GhostAvatarGroup'), {
        'aria-label': 'Reviewers',
        items: [{ id: 'ada', name: 'Ada' }],
        total: 3,
        ...props,
      }),
    member: 'overflow',
    callable: true,
    fallback: '2 more',
  },
  barChart: {
    render: (part, props) =>
      h(part('GhostBarChart'), {
        label: 'Findings by severity',
        series: severitySeries(),
        points: scans,
        ...props,
      }),
    member: 'legendLabel',
    fallback: 'Series',
    headlessOnly: true,
  },
  board: {
    render: (part, props) =>
      h(part('GhostBoard'), {
        'aria-label': 'Issues',
        columns: [{ id: 'todo', title: 'To do' }],
        cards: [],
        ...props,
      }),
    member: 'emptyColumn',
    fallback: 'No cards',
    headlessOnly: true,
  },
  breadcrumb: {
    render: (part, props) =>
      h(part('GhostBreadcrumb'), props, () => [
        h(part('GhostBreadcrumbList'), () => [
          h(part('GhostBreadcrumbItem'), () => [
            h(part('GhostBreadcrumbEllipsis'), () => 'Archive'),
          ]),
        ]),
      ]),
    member: 'ellipsis',
    fallback: 'Show more breadcrumb segments',
  },
  bulletChart: {
    render: (part, props) =>
      h(part('GhostBulletChart'), { label: 'Budget', segments: [], ...props }),
    member: 'empty',
    fallback: 'No data to chart',
    headlessOnly: true,
  },
  carousel: {
    render: (part, props) =>
      h(part('GhostCarousel'), {
        'aria-label': 'Photos',
        slides: [
          { value: 'a', label: 'Harbor' },
          { value: 'b', label: 'Bridge' },
        ],
        ...props,
      }),
    member: 'next',
    fallback: 'Next slide',
  },
  citation: {
    render: (part, props) =>
      h(part('GhostCitation'), {
        index: 1,
        href: 'https://example.com/guide',
        ...props,
      }),
    member: 'label',
    callable: true,
    fallback: 'Source 1',
  },
  codeBlock: {
    render: (part, props) =>
      h(part('GhostCodeBlock'), { code: 'pnpm add', ...props }),
    member: 'copy',
    fallback: 'Copy',
  },
  colorPicker: {
    render: (part, props) =>
      h(part('GhostColorPicker'), props, () => [
        h(part('GhostColorPickerTrigger'), { 'aria-label': 'Label color' }),
      ]),
    member: 'empty',
    fallback: 'No color',
  },
  combobox: {
    render: (part, props) =>
      h(
        part('GhostCombobox'),
        { required: true, name: 'owner', ...props },
        () => [h(part('GhostComboboxInput'), { 'aria-label': 'Owner' })],
      ),
    member: 'required',
    fallback: 'Select a value.',
  },
  comboChart: {
    render: (part, props) =>
      h(part('GhostComboChart'), {
        label: 'Orders',
        points: [],
        bars: [],
        lines: [],
        ...props,
      }),
    member: 'empty',
    fallback: 'No data to chart',
    headlessOnly: true,
  },
  commandPalette: {
    render: (part, props) =>
      h(
        part('GhostCommandPalette'),
        { defaultOpen: true, loading: true, ...props },
        () => [
          h(part('GhostCommandPaletteContent'), { 'aria-label': 'Go to' }),
        ],
      ),
    member: 'loading',
    fallback: 'Loading results',
  },
  copyButton: {
    render: (part, props) =>
      h(part('GhostCopyButton'), { text: 'a', ...props }),
    member: 'copy',
    fallback: 'Copy',
  },
  dataGridRanges: {
    render: (_part, props) => h(GridWithRanges, props),
    member: 'editProtected',
    fallback: 'Not changed: this would change cells that can’t be edited.',
    // An announcement keeps its words until the next one.
    act: async () => {
      document.querySelector<HTMLElement>('#paste')?.click()
      await nextTick()
      await nextTick()
    },
    headlessOnly: true,
  },
  dataTablePreset: {
    render: (part, props) =>
      h(
        part('GhostDataTable'),
        {
          ariaLabel: 'Invoices',
          columns: [{ id: 'id', header: 'Invoice', accessorKey: 'id' }],
          data: [{ id: 'a' }, { id: 'b' }, { id: 'c' }],
          getRowId: (row: { id: string }) => row.id,
          enableRowSelection: true,
        },
        () =>
          h(part('GhostDataTablePreset'), {
            enableRangeSelection: true,
            ...props,
          }),
      ),
    member: 'rangeSelected',
    callable: true,
    fallback: '2 more rows selected',
    // An announcement keeps its words until the next one.
    act: selectRowRange,
  },
  datePicker: {
    render: (part, props) =>
      h(part('GhostDatePicker'), props, () => [
        h(part('GhostDatePickerInput'), { 'aria-label': 'Due date' }),
        h(part('GhostDatePickerTrigger')),
      ]),
    member: 'chooseDate',
    fallback: 'Choose date',
  },
  dateTimePicker: {
    render: (part, props) =>
      h(part('GhostDateTimePicker'), props, () => [
        h(part('GhostDatePickerInput'), { 'aria-label': 'Date' }),
        h(part('GhostTimePickerInput'), { 'aria-label': 'Time' }),
        h(part('GhostTimePickerTrigger')),
      ]),
    member: 'trigger',
    fallback: 'Choose a time',
  },
  diff: {
    render: (part, props) =>
      h(part('GhostDiff'), { before: 'a\n', after: 'a\n', ...props }),
    member: 'noChanges',
    fallback: 'No changed lines',
  },
  editable: {
    render: (part, props) =>
      h(part('GhostEditable'), {
        label: 'Title',
        defaultValue: 'Plan',
        ...props,
      }),
    member: 'edit',
    callable: true,
    fallback: 'Edit Title',
  },
  fileUpload: {
    render: (part, props) =>
      h(
        part('GhostFileUpload'),
        { defaultValue: [new File(['a'], 'a.txt')], ...props },
        {
          default: (slot: { entries: { id: string; file: File }[] }) =>
            h(part('GhostFileUploadList'), { 'aria-label': 'Files' }, () =>
              slot.entries.map(({ id, file }) =>
                h(part('GhostFileUploadItem'), { key: id, file }, () =>
                  h(part('GhostFileUploadItemRemove'), null, () => 'x'),
                ),
              ),
            ),
        },
      ),
    member: 'removeLabel',
    callable: true,
    fallback: 'Remove a.txt',
  },
  floatingActionBar: {
    // The string is announced on opening, so each render opens a new bar.
    render: (part, props) =>
      h(OpenedOnMount, {
        bar: part('GhostFloatingActionBar'),
        key: Symbol(),
        ...props,
      }),
    member: 'opened',
    callable: true,
    fallback: 'Actions available',
  },
  formErrorSummary: {
    render: (part, props) =>
      h(
        headless.GhostForm,
        {
          schema: {
            '~standard': {
              version: 1,
              vendor: 'test',
              validate: (value: unknown) => ({ value }),
            },
          },
          values: {},
          initialIssues: [{ message: 'Not saved.' }],
        },
        () => [h(part('GhostFormErrorSummary'), props)],
      ),
    member: 'title',
    callable: true,
    fallback: 'There is a problem',
  },
  gantt: {
    render: (part, props) =>
      h(part('GhostGantt'), {
        'aria-label': 'Release plan',
        range: {
          start: new CalendarDate(2024, 6, 1),
          finish: new CalendarDate(2024, 6, 30),
        },
        tasks: [],
        ...props,
      }),
    member: 'columnDependencies',
    fallback: 'Dependencies',
    headlessOnly: true,
  },
  heatmap: {
    render: (part, props) =>
      h(part('GhostHeatmap'), {
        label: 'Visits',
        series: [],
        points: [],
        ...props,
      }),
    member: 'empty',
    fallback: 'No data to chart',
    headlessOnly: true,
  },
  lineChart: {
    render: (part, props) =>
      h(part('GhostLineChart'), {
        label: 'Weekly closures',
        series: teamSeries(),
        points: weeks,
        ...props,
      }),
    member: 'legendLabel',
    fallback: 'Series',
    headlessOnly: true,
  },
  pieChart: {
    render: (part, props) =>
      h(part('GhostPieChart'), { label: 'Browsers', slices: [], ...props }),
    member: 'empty',
    fallback: 'No data to chart',
    headlessOnly: true,
  },
  mention: {
    render: (part, props) =>
      h(
        part('GhostMention'),
        {
          defaultValue: '@',
          // The list opens once the caret is behind the `@`.
          onVnodeMounted: () => {
            const field = document.querySelector('textarea')
            if (!field) throw new Error('The text field is missing')
            field.focus()
            field.setSelectionRange(1, 1)
            document.dispatchEvent(new Event('selectionchange'))
          },
          ...props,
        },
        () => [
          h(part('GhostMentionInput'), {
            'aria-label': 'Note',
          }),
          h(part('GhostMentionContent'), () =>
            h(part('GhostMentionOption'), { value: 'ada', textValue: 'ada' }),
          ),
        ],
      ),
    member: 'listLabel',
    fallback: 'Suggestions',
  },
  navigationShell: {
    render: (part, props) =>
      h(part('GhostNavigationShell'), props, () => [
        h(part('GhostNavigationShellPanel'), () => 'Projects'),
      ]),
    member: 'label',
    fallback: 'Main navigation',
  },
  numberInput: {
    render: (part, props) =>
      h(part('GhostNumberInput'), { 'aria-label': 'Seats', ...props }),
    member: 'increment',
    fallback: 'Increase',
  },
  pagination: {
    render: (part, props) =>
      h(part('GhostPagination'), { pageCount: 3, ...props }),
    member: 'next',
    fallback: 'Next page',
  },
  promptComposer: {
    render: (part, props) =>
      h(part('GhostPromptComposer'), props, () => [
        h(part('GhostPromptComposerInput'), { 'aria-label': 'Message' }),
        h(part('GhostPromptComposerSubmit')),
      ]),
    member: 'send',
    fallback: 'Send',
  },
  passwordInput: {
    render: (part, props) =>
      h(part('GhostPasswordInput'), { 'aria-label': 'Password', ...props }),
    member: 'toggle',
    fallback: 'Show password',
  },
  queryBuilder: {
    render: (part, props) =>
      h(part('GhostQueryBuilder'), {
        'aria-label': 'Filter',
        fields: [{ id: 'title', label: 'Title', type: 'text' }],
        ...props,
      }),
    member: 'emptyRoot',
    fallback: 'No conditions. All issues match.',
    headlessOnly: true,
  },
  reasoning: {
    render: (part, props) =>
      h(part('GhostReasoning'), props, () => 'Compared both plans.'),
    member: 'complete',
    fallback: 'Reasoning',
  },
  rating: {
    render: (part, props) =>
      h(part('GhostRating'), {
        'aria-label': 'Service',
        readonly: true,
        ...props,
      }),
    member: 'empty',
    fallback: 'Not rated',
  },
  scatterChart: {
    render: (part, props) =>
      h(part('GhostScatterChart'), {
        label: 'Reviews',
        series: [],
        x: { label: 'Lines' },
        y: { label: 'Hours' },
        ...props,
      }),
    member: 'empty',
    fallback: 'No data to chart',
    headlessOnly: true,
  },
  scheduler: {
    render: (part, props) =>
      h(part('GhostScheduler'), {
        'aria-label': 'Workshop day',
        timeZone: 'America/Chicago',
        view: 'agenda',
        range: {
          start: chicago('00:00'),
          end: chicago('00:00').add({ days: 1 }),
        },
        events: [],
        ...props,
      }),
    member: 'emptyDay',
    fallback: 'No appointments',
    headlessOnly: true,
  },
  select: {
    render: (part, props) =>
      h(part('GhostSelect'), { required: true, name: 'plan', ...props }, () => [
        h(part('GhostSelectTrigger'), { 'aria-label': 'Plan' }),
      ]),
    member: 'required',
    fallback: 'Select a value.',
  },
  slider: {
    render: (part, props) =>
      h(part('GhostSlider'), {
        defaultValue: [20, 80],
        range: true,
        'aria-label': 'Price',
        ...props,
      }),
    member: 'minimum',
    fallback: 'minimum',
  },
  sparkline: {
    render: (part, props) =>
      h(part('GhostSparkline'), { label: 'Visits', values: [1, 2], ...props }),
    member: 'summary',
    callable: true,
    fallback: 'Visits',
    headlessOnly: true,
  },
  stepper: {
    render: (part, props) =>
      h(part('GhostStepper'), {
        steps: [
          { value: 'dates', label: 'Dates' },
          { value: 'payment', label: 'Payment' },
        ],
        ...props,
      }),
    member: 'position',
    callable: true,
    fallback: 'Step 1 of 2',
  },
  tagsInput: {
    render: (part, props) =>
      h(part('GhostTagsInput'), {
        'aria-label': 'Labels',
        defaultValue: ['bug'],
        ...props,
      }),
    member: 'removeLabel',
    callable: true,
    fallback: 'Remove bug',
  },
  timePicker: {
    render: (part, props) =>
      h(part('GhostTimePicker'), props, () => [
        h(part('GhostTimePickerInput'), { 'aria-label': 'Start' }),
        h(part('GhostTimePickerTrigger')),
      ]),
    member: 'trigger',
    fallback: 'Choose a time',
  },
  toolCall: {
    render: (part, props) =>
      h(part('GhostToolCall'), {
        callId: 'call-1',
        name: 'read_file',
        status: 'awaiting-approval',
        ...props,
      }),
    member: 'approve',
    fallback: 'Approve',
  },
  tour: {
    render: (part, props) =>
      h(part('GhostTour'), {
        defaultOpen: true,
        steps: [{ value: 'a', title: 'Search', description: 'Find it.' }],
        ...props,
      }),
    member: 'skip',
    fallback: 'Skip tour',
  },
  transfer: {
    render: (part, props) =>
      h(part('GhostTransfer'), {
        'aria-label': 'Permissions',
        items: [],
        ...props,
      }),
    member: 'empty',
    fallback: 'No items',
  },
  treeSelect: {
    render: (part, props) =>
      h(
        part('GhostTreeSelect'),
        { items: [], required: true, name: 'folder', ...props },
        () => [h(part('GhostTreeSelectTrigger'), { 'aria-label': 'Folder' })],
      ),
    member: 'required',
    fallback: 'Select a value.',
  },
}

/** Markup plus native validation messages. */
function read(): string {
  const inputs = document.querySelectorAll<HTMLInputElement>('input, button')
  return [
    document.body.innerHTML,
    ...Array.from(inputs, (input) => input.validationMessage),
  ].join('\n')
}

const pascal = (family: string) =>
  `Ghost${family.charAt(0).toUpperCase()}${family.slice(1)}`

/** Each message names one tag, so one text for all of them would be wrong. */
const perInstance = new Set(['GhostTag'])

/** A composable, so no root of its family has the prop. */
const composableRows = new Set(['GhostDataGridRanges'])
/** Its family has a row already, for a root that reads the same messages. */
const sharedRows = new Set([
  'GhostDiffSideBySide',
  'GhostGanttRoot',
  'GhostSchedulerRoot',
])

it('has a row for every root with a `messages` prop', () => {
  const directory = resolve('packages/vue/manifests')
  const roots = readdirSync(directory)
    .filter((file) => file.endsWith('.manifest.json'))
    .map(
      (file) =>
        JSON.parse(readFileSync(resolve(directory, file), 'utf8')) as {
          name: string
          props?: { name: string }[]
        },
    )
    .filter(
      ({ name, props }) =>
        name !== 'GhostConfigProvider' &&
        !perInstance.has(name) &&
        !sharedRows.has(name) &&
        props?.some((prop) => prop.name === 'messages'),
    )
    .map(({ name }) => name)
  expect(
    Object.keys(rows)
      .map(pascal)
      .filter((name) => !composableRows.has(name))
      .sort(),
  ).toEqual(roots.sort())
})

describe.each(layers)('messages, %s', (layer, library) => {
  const families = Object.entries(rows).filter(
    ([, row]) => layer === 'headless' || !row.headlessOnly,
  )
  const part = (name: string): Component => {
    const component = library[name]
    if (!component) throw new Error(`Missing ${name}`)
    return component as Component
  }

  it.each(families)('%s: own prop, provider, default', async (family, row) => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const strings = (text: string): Props => ({
      [row.member]: row.callable ? () => text : text,
    })
    const own = ref<Props>({})
    const provider = ref<Props>({
      messages: { [family]: strings('From provider') },
    })
    const update = async () => {
      await nextTick()
      await row.act?.()
    }
    show(() => [
      h(GhostConfigProvider, provider.value, () => [
        row.render(part, own.value),
      ]),
    ])
    await update()
    expect(read()).toContain('From provider')

    own.value = { messages: { [row.member]: undefined } }
    await update()
    expect(read()).toContain('From provider')

    own.value = { messages: strings('From prop') }
    await update()
    expect(read()).toContain('From prop')
    expect(read()).not.toContain('From provider')

    own.value = {}
    provider.value = {}
    await update()
    expect(read()).toContain(row.fallback)
    expect(read()).not.toContain('From')

    // An unset string from either side alone must not hide the built-in one.
    provider.value = { messages: { [family]: { [row.member]: undefined } } }
    await update()
    expect(read()).toContain(row.fallback)
    provider.value = {}
    own.value = { messages: { [row.member]: undefined } }
    await update()
    expect(read()).toContain(row.fallback)
  })
})

describe('messages of nested providers', () => {
  const plans = (messages?: headless.GhostSelectMessages) =>
    h(
      GhostSelect,
      { multiple: true, required: true, name: 'plan', messages },
      () => [h(headless.GhostSelectTrigger, { 'aria-label': 'Plan' })],
    )

  it('merges by member and leaves other fields alone', () => {
    let config: ReturnType<typeof headless.useGhostConfig> | undefined
    const Probe = defineComponent(() => {
      config = headless.useGhostConfig()
      return () => plans()
    })
    const slider = { minimum: 'lowest' }
    const inner: Props = {
      messages: { select: { listSeparator: ' / ', required: undefined } },
    }
    show(() => [
      h(
        GhostConfigProvider,
        {
          locale: 'en-GB',
          messages: { select: { required: 'Choose a plan.' }, slider },
        },
        () => h(GhostConfigProvider, inner, () => h(Probe)),
      ),
    ])
    expect(read()).toContain('Choose a plan.')
    expect(config?.value).toMatchObject({
      locale: 'en-GB',
      messages: {
        select: { required: 'Choose a plan.', listSeparator: ' / ' },
        slider: { minimum: 'lowest' },
      },
    })
  })

  it('does not share strings between families with one interface', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    show(() => [
      h(
        GhostConfigProvider,
        { messages: { combobox: { loading: 'Only combobox' } } },
        () =>
          rows.commandPalette.render(
            (name) => (headless as Library)[name] as Component,
            {},
          ),
      ),
    ])
    expect(read()).toContain('Loading results')
    expect(read()).not.toContain('Only combobox')
  })

  it('re-renders only the family whose strings changed', async () => {
    const rendered = vi.fn()
    const board = { emptyColumn: 'Nothing here' }
    const options = shallowRef<headless.GhostConfigOptions>({
      messages: { board },
    })
    const Provide = defineComponent((_props, { slots }) => {
      headless.provideGhostConfig(options)
      return () => slots['default']?.()
    })
    // The heading slot runs whenever the board renders.
    const Board = defineComponent(
      () => () =>
        h(
          headless.GhostBoard,
          {
            'aria-label': 'Issues',
            columns: [{ id: 'todo', title: 'To do' }],
            cards: [],
          },
          {
            columnHeading: () => {
              rendered()
              return 'To do'
            },
          },
        ),
    )
    show(() => [h(Provide, null, () => h(Board))])
    rendered.mockClear()
    options.value = { messages: { board, select: { required: 'Pick one.' } } }
    await nextTick()
    expect(rendered).not.toHaveBeenCalled()
    options.value = { messages: { board: { emptyColumn: 'Empty' } } }
    await nextTick()
    expect(read()).toContain('Empty')
    expect(rendered).toHaveBeenCalled()
  })
})
