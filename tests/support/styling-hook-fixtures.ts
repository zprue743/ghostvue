/*
 * What no example shows of the documented styling hooks, for
 * tests/integration/component-styling-hooks.test.ts. Each fixture is consumer
 * code: it is mounted and walked like an example, and its steps run in order
 * with a walk after each one. Adding one changes no docs page or screenshot.
 */
import { parseZonedDateTime } from '@internationalized/date'
import { flushPromises } from '@vue/test-utils'
import { vi } from 'vitest'
import {
  type Component,
  type VNode,
  defineComponent,
  h,
  onMounted,
  shallowRef,
} from 'vue'

import * as themed from '../../packages/themes/src/index'
import * as headless from '../../packages/vue/src/index'

type Step = () => void | Promise<void>

/* Generic and overloaded components do not fit the types of `h`. */
const ui = headless as unknown as Record<string, Component>
const skin = themed as unknown as Record<string, Component>

type Props = Record<string, unknown>

function exported(library: Record<string, Component>, name: string): Component {
  const component = library[name]
  if (!component) throw new Error(`${name} is not exported`)
  return component
}

function render(
  library: Record<string, Component>,
  name: string,
  props: Props | null,
  children?: unknown,
): VNode {
  const component = exported(library, name)
  if (children === undefined) return h(component, props)
  return h(component, props, {
    default: typeof children === 'function' ? children : () => children,
  })
}

const vue = (name: string, props: Props | null = null, children?: unknown) =>
  render(ui, name, props, children)
const theme = (name: string, props: Props | null = null, children?: unknown) =>
  render(skin, name, props, children)

const never = () => new Promise<never>(() => undefined)
/* A submit handler that never finishes. */
const wait = (event: { waitUntil: (done: Promise<never>) => void }) => {
  event.waitUntil(never())
}
const fruit = [
  { value: 'apple', label: 'Apple' },
  { value: 'pear', label: 'Pear' },
]

function find(selector: string): HTMLElement {
  const element = document.body.querySelector<HTMLElement>(selector)
  if (!element) throw new Error(`No element matches ${selector}`)
  return element
}

const click =
  (selector: string): Step =>
  () => {
    find(selector).click()
  }

const focus =
  (selector: string): Step =>
  () => {
    find(selector).focus()
  }

const keydown =
  (selector: string, key: string): Step =>
  () => {
    const element = find(selector)
    element.focus()
    element.dispatchEvent(
      new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
    )
  }

const pointer =
  (selector: string, type: string, init: PointerEventInit = {}): Step =>
  () => {
    find(selector).dispatchEvent(
      new PointerEvent(type, {
        bubbles: true,
        cancelable: true,
        isPrimary: true,
        pointerType: 'mouse',
        pointerId: 1,
        ...init,
      }),
    )
  }

const write =
  (selector: string, value: string): Step =>
  () => {
    const field = find(selector) as HTMLTextAreaElement
    field.focus()
    field.value = value
    field.dispatchEvent(new Event('input', { bubbles: true }))
  }

const frame: Step = () =>
  new Promise<void>((resolve) => {
    requestAnimationFrame(() => {
      resolve()
    })
  })

// ---- Charts -----------------------------------------------------------------

const names = ['One', 'Two', 'Three', 'Four', 'Five', 'Six']
const points = ['a', 'b', 'c'].map((key) => ({ key, label: key }))

/* The second series has no value at the middle point. */
const series = (count: number, high = 10) =>
  names.slice(0, count).map((label, index) => ({
    key: label,
    label,
    values: points.map((point, at) => ({
      pointKey: point.key,
      value: index === 1 && at === 1 ? null : high - index,
    })),
  }))

const references = [1, 2, 3].map((value) => ({
  value,
  label: `Line ${String(value)}`,
}))

const opened = { seriesKey: 'One', pointKey: 'a' }

/* jsdom has no elementFromPoint, which a heatmap finds the cell with. */
const pointAtACell: Step = async () => {
  const cell = find('[data-part="grid"] tbody td')
  Object.defineProperty(document, 'elementFromPoint', {
    configurable: true,
    value: () => cell,
  })
  cell.dispatchEvent(
    new PointerEvent('pointermove', { bubbles: true, pointerType: 'mouse' }),
  )
  await frame()
  await flushPromises()
}

const forgetTheCell: Step = () => {
  Reflect.deleteProperty(document, 'elementFromPoint')
}

/* Moves the pointer over the plot until it is on a value. */
const pointAtAValue: Step = async () => {
  const grid = find('[data-part="grid"]')
  for (let x = 20; x < 640; x += 20) {
    for (const y of [60, 160, 260]) {
      grid.dispatchEvent(
        new PointerEvent('pointermove', {
          bubbles: true,
          pointerType: 'mouse',
          clientX: x,
          clientY: y,
        }),
      )
      await frame()
      await flushPromises()
      if (grid.hasAttribute('data-press-activates')) return
    }
  }
}

const hoverTheLegend = pointer('[data-part="legend"] button', 'pointerover')

const chart = (name: string, props: Props) => () =>
  vue(name, {
    label: 'Work',
    points,
    interactiveLegend: true,
    defaultValuesTableOpen: true,
    dir: 'rtl',
    activatable: true,
    openedPoint: opened,
    ...props,
  })

// ---- Overlays that play an exit motion --------------------------------------

/*
 * jsdom runs no animation, so a surface leaves at once. This one has a motion
 * that never ends, so a closed surface stays and shows `data-state="closed"`.
 */
const startAnExitMotion: Step = () => {
  Object.defineProperty(Element.prototype, 'getAnimations', {
    configurable: true,
    value(this: Element) {
      return [
        {
          playState: 'running',
          playbackRate: 1,
          finished: never(),
          effect: {
            target: this,
            getComputedTiming: () => ({
              endTime: 60_000,
              localTime: 0,
              iterations: 1,
            }),
          },
        },
      ]
    },
  })
}

const endExitMotions: Step = () => {
  Reflect.deleteProperty(Element.prototype, 'getAnimations')
}

const open = shallowRef(true)

const surfaces: Readonly<Record<string, () => VNode>> = {
  alert: () =>
    vue('GhostAlertDialog', {
      open: open.value,
      title: 'Delete',
      description: 'Gone.',
      confirmLabel: 'Delete it',
    }),
  dialog: () =>
    vue('GhostDialog', { open: open.value }, () => [
      vue('GhostDialogOverlay'),
      vue('GhostDialogContent', { 'aria-label': 'A' }, 'A'),
    ]),
  drawer: () =>
    vue('GhostDrawer', { open: open.value }, () => [
      vue('GhostDrawerOverlay'),
      vue('GhostDrawerContent', { 'aria-label': 'B' }, 'B'),
    ]),
  popover: () =>
    vue('GhostPopover', { open: open.value }, () => [
      vue('GhostPopoverTrigger', null, 'Open'),
      vue('GhostPopoverContent', { 'aria-label': 'C' }, 'C'),
    ]),
  hover: () =>
    vue('GhostHoverCard', { open: open.value }, () => [
      vue('GhostHoverCardTrigger', { href: '#d' }, 'Who'),
      vue('GhostHoverCardContent', null, 'D'),
    ]),
  dropdown: () =>
    vue('GhostDropdownMenu', { open: open.value }, () => [
      vue('GhostDropdownMenuTrigger', null, 'Menu'),
      vue('GhostDropdownMenuContent', null, () =>
        vue('GhostSubmenu', { open: open.value }, () => [
          vue('GhostSubmenuTrigger', null, 'More'),
          vue('GhostSubmenuContent', null, () =>
            vue('GhostDropdownMenuItem', null, 'E'),
          ),
        ]),
      ),
    ]),
  menubar: () =>
    vue('GhostMenubar', { 'aria-label': 'App' }, () =>
      vue('GhostMenubarMenu', { open: open.value }, () => [
        vue('GhostMenubarTrigger', null, 'File'),
        vue('GhostMenubarContent', null, () =>
          vue('GhostMenubarItem', null, 'F'),
        ),
      ]),
    ),
  context: () =>
    vue('GhostContextMenu', { open: open.value }, () => [
      vue('GhostContextMenuTrigger', null, 'Row'),
      vue('GhostContextMenuContent', { 'aria-label': 'G' }, () =>
        vue('GhostContextMenuItem', null, 'G'),
      ),
    ]),
  palette: () =>
    vue('GhostCommandPalette', { open: open.value }, () => [
      vue('GhostCommandPaletteOverlay'),
      vue('GhostCommandPaletteContent', null, () => 'H'),
    ]),
  datePicker: () =>
    vue('GhostDatePicker', { open: open.value }, () => [
      vue('GhostDatePickerInput', { 'aria-label': 'Day' }),
      vue('GhostDatePickerTrigger', null, 'Pick'),
      vue('GhostDatePickerContent', null, 'I'),
    ]),
  colorPicker: () =>
    vue('GhostColorPicker', { open: open.value }, () => [
      vue('GhostColorPickerTrigger', { 'aria-label': 'Color' }),
      vue('GhostColorPickerContent', null, () => vue('GhostColorPickerPanel')),
    ]),
  actionBar: () =>
    vue('GhostFloatingActionBar', { open: open.value, label: 'Bar' }, 'J'),
  navigation: () =>
    vue(
      'GhostNavigationMenu',
      { modelValue: open.value ? 'one' : '', 'aria-label': 'Site' },
      () =>
        vue('GhostNavigationMenuList', null, () =>
          vue('GhostNavigationMenuItem', { value: 'one' }, () => [
            vue('GhostNavigationMenuTrigger', null, 'One'),
            vue('GhostNavigationMenuContent', null, 'N'),
          ]),
        ),
    ),
  tour: () =>
    vue('GhostTour', {
      open: open.value,
      steps: [{ id: 'one', title: 'One', description: 'K' }],
    }),
}

/* One fixture for each surface, so that no modal one covers another. */
const exitFixtures = Object.fromEntries(
  Object.entries(surfaces).map(([name, surface]) => [
    `fixture/hooks/exit-${name}`,
    defineComponent(() => {
      open.value = true
      return () => [
        h(
          'button',
          {
            id: 'close-them',
            type: 'button',
            onClick: () => {
              open.value = false
            },
          },
          'Close',
        ),
        surface(),
      ]
    }),
  ]),
)

const exitSteps = Object.fromEntries(
  Object.keys(exitFixtures).map((id) => [
    id,
    [startAnExitMotion, click('#close-them'), endExitMotions],
  ]),
)

// ---- Fixtures ---------------------------------------------------------------

const placements = ['top', 'right', 'bottom', 'left'].flatMap((side) => [
  side,
  `${side}-start`,
  `${side}-end`,
])

/* Publishes one toast of each type as soon as it is mounted. */
const Publish = defineComponent({
  setup() {
    const { toast } = headless.useGhostToast()
    onMounted(() => {
      for (const type of ['success', 'warning', 'error', 'default'] as const) {
        toast({ title: type, type })
      }
    })
    return () => null
  },
})

const stay = [
  {
    key: 'work',
    label: 'Work',
    values: [
      { pointKey: 'a', value: 1 },
      { pointKey: 'b', value: null },
      { pointKey: 'c', value: 100 },
    ],
  },
]

export const hookFixtures: Readonly<Record<string, Component>> = {
  ...exitFixtures,

  'fixture/hooks/controls': () => [
    vue('GhostCheckboxGroup', { disabled: true, 'aria-label': 'A' }, 'A'),
    vue('GhostRadioGroup', { disabled: true, 'aria-label': 'B' }, 'B'),
    theme('GhostCheckboxGroup', { disabled: true, 'aria-label': 'C' }, 'C'),
    vue('GhostCollapsible', { defaultOpen: true }, () => [
      vue('GhostCollapsibleTrigger', null, 'D'),
      vue('GhostCollapsibleContent', { disableAnimation: true }, 'D'),
    ]),
    vue('GhostNumberInput', { invalid: true, 'aria-label': 'F' }),
    vue('GhostNumberInput', { readonly: true, 'aria-label': 'G' }),
    vue('GhostRating', { disabled: true, 'aria-label': 'H' }),
    vue('GhostRating', { invalid: true, 'aria-label': 'I' }),
    theme('GhostRating', { invalid: true, 'aria-label': 'J' }),
    theme('GhostRating', { disabled: true, 'aria-label': 'K' }),
    vue('GhostMeter', { value: Number.NaN, 'aria-label': 'L' }),
    vue('GhostPagination', { total: 30, pageSize: 10, disabled: true }),
    vue(
      'GhostSplitter',
      { disabled: true, collapsible: true, defaultCollapsed: true },
      () => [
        vue('GhostSplitterPanel', { side: 'start' }, 'M'),
        vue('GhostSplitterHandle', { 'aria-label': 'Resize' }),
        vue('GhostSplitterPanel', { side: 'end' }, 'N'),
      ],
    ),
    vue('GhostSplitter', { unsplit: true }, () => [
      vue('GhostSplitterPanel', { side: 'start' }, 'O'),
      vue('GhostSplitterPanel', { side: 'end' }, 'P'),
    ]),
    vue('GhostEditable', { disabled: true, 'aria-label': 'Q' }),
    vue('GhostEditable', { readonly: true, 'aria-label': 'R' }),
    vue('GhostTagsInput', { disabled: true, 'aria-label': 'S' }),
    vue('GhostTagsInput', { invalid: true, 'aria-label': 'T' }),
    theme('GhostTagsInput', { size: 'sm', 'data-size': 'sm' }),
    theme('GhostTagsInput', { size: 'lg', 'data-size': 'lg' }),
    vue('GhostTransfer', { invalid: true, items: fruit }),
    vue('GhostColorPicker', { disabled: true }, () => [
      vue('GhostColorPickerTrigger', { 'aria-label': 'Color' }),
      vue('GhostColorPickerPanel'),
    ]),
    vue('GhostTreeSelect', { disabled: true, items: fruit }, () => [
      vue('GhostTreeSelectTrigger', { 'aria-label': 'Fruit' }),
    ]),
    ...['sm', 'lg'].map((size) =>
      theme('GhostTreeSelect', { items: fruit }, () => [
        theme('GhostTreeSelectTrigger', {
          'aria-label': 'Fruit',
          block: true,
          size,
          'data-size': size,
        }),
      ]),
    ),
    ...['sm', 'lg'].map((size) =>
      theme('GhostColorPicker', null, () => [
        theme('GhostColorPickerTrigger', {
          'aria-label': 'Color',
          block: true,
          size,
          'data-size': size,
        }),
      ]),
    ),
    vue('GhostAccordion', { defaultValue: 'a' }, () =>
      vue('GhostAccordionItem', { value: 'a' }, () => [
        vue('GhostAccordionTrigger', null, 'A'),
        vue('GhostAccordionContent', { disableAnimation: true }, 'A'),
      ]),
    ),
    vue('GhostPinInput', { 'aria-label': 'Code', class: 'code' }),
    vue('GhostInteractiveSurface', { class: 'surface' }),
    vue('GhostContextMenu', { open: true }, () =>
      vue('GhostContextMenuContent', { 'aria-label': 'Tone' }, () =>
        theme('GhostContextMenuItem', { tone: 'danger' }, 'Tone'),
      ),
    ),
    vue('GhostDropdownMenu', { open: true }, () =>
      vue('GhostDropdownMenuContent', null, () => [
        vue('GhostDropdownMenuCheckboxItem', { disabled: true }, 'U'),
        vue('GhostDropdownMenuRadioGroup', { disabled: true }, () =>
          vue('GhostDropdownMenuRadioItem', { value: 'v' }, 'V'),
        ),
        theme('GhostDropdownMenuItem', { tone: 'danger' }, 'W'),
      ]),
    ),
    vue('GhostContextMenu', { open: true }, () =>
      vue('GhostContextMenuContent', { 'aria-label': 'X' }, () => [
        vue('GhostContextMenuCheckboxItem', { disabled: true }, 'X'),
        vue('GhostContextMenuRadioGroup', { disabled: true }, () =>
          vue('GhostContextMenuRadioItem', { value: 'y' }, 'Y'),
        ),
      ]),
    ),
    vue('GhostMenubar', { 'aria-label': 'App' }, () =>
      vue('GhostMenubarMenu', { open: true }, () => [
        vue('GhostMenubarTrigger', null, 'File'),
        vue('GhostMenubarContent', null, () => [
          vue('GhostMenubarCheckboxItem', { disabled: true }, 'Z'),
          vue('GhostMenubarRadioGroup', { disabled: true }, () =>
            vue('GhostMenubarRadioItem', { value: 'z' }, 'Z'),
          ),
          theme('GhostMenubarItem', { tone: 'danger' }, 'Z'),
        ]),
      ]),
    ),
  ],

  'fixture/hooks/fields': () => [
    vue('GhostDatePicker', { readonly: true }, () => [
      vue('GhostDatePickerInput', { 'aria-label': 'A' }),
    ]),
    vue('GhostTimePicker', { readonly: true }, () => [
      vue('GhostTimePickerInput', { 'aria-label': 'B' }),
    ]),
    vue('GhostTimePicker', { disabled: true }, () => [
      vue('GhostTimePickerInput', { 'aria-label': 'C' }),
    ]),
    theme('GhostTimePicker', null, () => [
      theme('GhostTimePickerInput', {
        'aria-label': 'Small',
        size: 'sm',
        'data-size': 'sm',
      }),
      theme('GhostTimePickerInput', {
        'aria-label': 'D',
        block: true,
        size: 'lg',
        'data-size': 'lg',
      }),
    ]),
    theme('GhostDatePicker', null, () => [
      theme('GhostDatePickerInput', {
        'aria-label': 'Day',
        block: true,
        size: 'sm',
      }),
      theme('GhostDatePickerInput', { 'aria-label': 'Large day', size: 'lg' }),
    ]),
    vue('GhostNavigationShell', { breakpoint: 'lg' }),
    vue('GhostScrollArea', { orientation: 'both', 'aria-label': 'E' }, 'E'),
    vue(
      'GhostScrollArea',
      { stickToBottom: true, stuck: false, 'aria-label': 'F' },
      'F',
    ),
    vue('GhostSegmentedControl', { 'aria-label': 'G' }, () => [
      vue('GhostSegmentedControlItem', { value: 'g' }, 'G'),
    ]),
    theme('GhostToggleGroup', { size: 'lg', 'aria-label': 'H' }, 'H'),
    theme('GhostTabs', null, () => [
      theme('GhostTabsList', {
        size: 'lg',
        'data-size': 'lg',
        'aria-label': 'Tabs',
      }),
    ]),
    ...['sm', 'lg'].map((size) =>
      theme('GhostDatePicker', null, () => [
        theme('GhostDatePickerTrigger', {
          size,
          'data-size': size,
          'aria-label': 'Pick',
        }),
      ]),
    ),
    theme(
      'GhostSegmentedControl',
      { size: 'lg', 'data-size': 'lg', 'aria-label': 'Large' },
      'S',
    ),
    ...['sm', 'lg'].map((size) =>
      theme('GhostTimePicker', null, () => [
        theme('GhostTimePickerTrigger', {
          size,
          'data-size': size,
          'aria-label': 'Pick',
        }),
      ]),
    ),
    theme('GhostSelect', null, () => [
      theme('GhostSelectTrigger', {
        size: 'lg',
        'data-size': 'lg',
        'aria-label': 'I',
      }),
    ]),
    vue('GhostSparkline', { label: 'K', values: [] }),
    theme('GhostButton', { block: true }, 'L'),
    ...[1, 2, 3, 4, 5].map((level) =>
      theme('GhostCard', {
        'data-elevation': String(level),
        'data-material': 'solid',
      }),
    ),
  ],

  'fixture/hooks/placements': defineComponent(() => {
    const shown = shallowRef(false)
    const popover = (placement: string) =>
      vue('GhostPopover', { open: true }, () => [
        vue('GhostPopoverTrigger', null, placement),
        vue(
          'GhostPopoverContent',
          { placement, 'aria-label': placement },
          placement,
        ),
      ])
    return () => [
      h(
        'button',
        {
          id: 'show-popovers',
          type: 'button',
          onClick: () => {
            shown.value = true
          },
        },
        'Show',
      ),
      ...(shown.value ? placements.map(popover) : []),
    ]
  }),

  'fixture/hooks/combobox-sizes': () =>
    (['sm', 'lg'] as const).map((size) =>
      vue('GhostCombobox', null, () => [
        theme('GhostComboboxInput', { 'aria-label': size, size }),
        theme('GhostComboboxTrigger', { 'aria-label': size, size }),
      ]),
    ),

  'fixture/hooks/drawer-sides': () =>
    ['start', 'top', 'bottom'].map((side) =>
      vue('GhostDrawer', { side }, () => vue('GhostDrawerTrigger', null, side)),
    ),

  'fixture/hooks/alert-running': () =>
    vue('GhostAlertDialog', {
      defaultOpen: true,
      title: 'Delete',
      description: 'Gone.',
      confirmLabel: 'Delete it',
      action: never,
    }),

  'fixture/hooks/alert-blocked': () =>
    vue('GhostAlertDialog', {
      defaultOpen: true,
      title: 'Delete',
      description: 'Gone.',
      confirmLabel: 'Delete it',
      confirmDisabled: true,
      action: never,
    }),

  'fixture/hooks/file-upload': () =>
    [{ disabled: true }, { invalid: true }, {}].flatMap((props, index) => [
      vue('GhostFileUpload', props, () => [
        vue('GhostFileUploadDropzone', { class: `zone-${String(index)}` }),
        vue('GhostFileUploadTrigger', null, 'Pick'),
      ]),
      theme('GhostFileUpload', { ...props, 'data-tone': 'accent' }, () => [
        theme('GhostFileUploadDropzone'),
      ]),
    ]),

  'fixture/hooks/combobox': () =>
    vue('GhostCombobox', { open: true }, () => [
      vue('GhostComboboxInput', { 'aria-label': 'Fruit' }),
      vue('GhostComboboxContent', null, () => [
        vue('GhostComboboxOption', { value: 'apple' }, 'Apple'),
        vue('GhostComboboxOption', { value: 'pear', disabled: true }, 'Pear'),
      ]),
    ]),

  'fixture/hooks/composer': () =>
    [{ disabled: true, busy: true }, { busy: false }].map((props, index) =>
      vue('GhostPromptComposer', props, () => [
        vue('GhostPromptComposerInput', {
          'aria-label': 'Prompt',
          readonly: index === 1,
        }),
        vue('GhostPromptComposerSubmit', null, 'Send'),
        vue('GhostPromptComposerStop', null, 'Stop'),
      ]),
    ),

  'fixture/hooks/palette': () =>
    theme('GhostCommandPalette', { open: true }, () => [
      theme('GhostCommandPaletteContent', null, () => [
        theme('GhostCommandPaletteInput', { 'aria-label': 'Search' }),
        theme('GhostCommandPaletteList', null, () =>
          theme('GhostCommandPaletteItem', { value: 'one' }, 'One'),
        ),
      ]),
    ]),

  'fixture/hooks/tree': () =>
    vue(
      'GhostTree',
      { 'aria-label': 'Files', checkable: true, selectionMode: 'multiple' },
      () =>
        vue('GhostTreeItem', { value: 'one', indeterminate: true }, () =>
          vue('GhostTreeTrigger', null, 'One'),
        ),
    ),

  'fixture/hooks/mention': () =>
    vue('GhostMention', { triggers: [{ char: '@', items: [] }] }, () => [
      vue('GhostMentionInput', { 'aria-label': 'Note' }),
      vue('GhostMentionContent'),
    ]),

  'fixture/hooks/ambiguous-time': () =>
    // 1:30 happens twice on this day in Chicago.
    vue(
      'GhostDateTimePicker',
      {
        timeZone: 'America/Chicago',
        defaultValue: parseZonedDateTime(
          '2027-11-07T01:30-06:00[America/Chicago]',
        ),
        disabled: true,
      },
      () => [
        vue('GhostDatePickerInput', { 'aria-label': 'Day' }),
        vue('GhostTimePickerInput', { 'aria-label': 'Time' }),
        vue('GhostDateTimePickerOccurrence'),
      ],
    ),

  'fixture/hooks/surface': () => [
    theme('GhostCard', {
      effects: ['spotlight'],
      interactive: 'spotlight',
      class: 'tracked-card',
    }),
    theme('GhostButton', { interactive: 'spotlight', class: 'tracked' }, 'A'),
  ],

  'fixture/hooks/form-waiting': defineComponent(() => {
    const checked = shallowRef<{ validate: () => unknown } | null>(null)
    const schema = {
      '~standard': { version: 1, vendor: 'fixture', validate: never },
    }
    return () => [
      vue('GhostForm', { onSubmit: wait, 'aria-label': 'Send' }, () =>
        h('button', { type: 'submit', class: 'send' }, 'Send'),
      ),
      h(
        exported(ui, 'GhostForm'),
        {
          schema,
          'aria-label': 'Check',
          ref: (form: unknown) => {
            checked.value = form as { validate: () => unknown } | null
          },
        },
        () => null,
      ),
      h(
        'button',
        {
          type: 'button',
          class: 'check',
          onClick: () => {
            void checked.value?.validate()
          },
        },
        'Check',
      ),
    ]
  }),

  'fixture/hooks/copy': () => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: (text: string) =>
          text === 'fails'
            ? Promise.reject(new Error('refused'))
            : Promise.resolve(),
      },
    })
    const lines = Array.from({ length: 20 }, (_, line) => String(line))
    return [
      vue('GhostCopyButton', { text: 'works', class: 'works' }),
      vue('GhostCopyButton', { text: 'fails', class: 'fails' }),
      theme('GhostCopyButton', { text: 'works', class: 'themed-works' }),
      theme('GhostCopyButton', { text: 'fails', class: 'themed-fails' }),
      vue('GhostCodeBlock', {
        code: lines.join('\n'),
        foldLines: 3,
        wrap: true,
        class: 'folded',
      }),
      vue('GhostCodeBlock', { code: 'fails', class: 'refused' }),
    ]
  },

  'fixture/hooks/tool-call': () =>
    ['approve', 'reject'].map((callId) =>
      vue('GhostToolCall', {
        name: 'delete',
        callId,
        status: 'awaiting-approval',
        input: {},
        defaultOpen: true,
        class: callId,
      }),
    ),

  'fixture/hooks/citation': () => vue('GhostCitation', { index: 1 }),

  'fixture/hooks/chat': () => vue('GhostChatMessage', { status: 'streaming' }),

  'fixture/hooks/query': () => {
    const fields = headless.defineQueryFields([
      { id: 'title', label: 'Title', type: 'text' },
    ] as const)
    const stored = {
      version: 1,
      root: {
        kind: 'group',
        id: 'root',
        combinator: 'and',
        not: true,
        children: [
          {
            kind: 'rule',
            id: 'gone',
            field: 'gone',
            operator: 'equals',
            value: 'x',
          },
        ],
      },
    }
    return [{ disabled: true }, { readonly: true }].map((props) =>
      vue('GhostQueryBuilder', {
        ...props,
        fields,
        defaultExpression: stored,
        'aria-label': 'Filter',
      }),
    )
  },

  'fixture/hooks/toasts': () =>
    vue('GhostToastProvider', null, () => [
      h(Publish),
      vue('GhostToastViewport'),
    ]),
  'fixture/hooks/themed-toasts': () =>
    ['top-start', 'top', 'top-end', 'bottom-start', 'bottom'].map((placement) =>
      theme('GhostToastProvider', null, () => [
        h(Publish),
        h(
          exported(skin, 'GhostToastViewport'),
          { placement },
          {
            toast: (slot: { toast: unknown }) =>
              theme(
                'GhostToast',
                {
                  toast: slot.toast,
                  variant: 'solid',
                  tone: placement === 'top' ? 'accent' : undefined,
                },
                'Saved',
              ),
          },
        ),
      ]),
    ),

  'fixture/hooks/grid': () => [
    vue('GhostDataGrid', {
      'aria-label': 'Cells',
      data: [{ id: '1', a: 'x', b: 'y' }],
      getRowId: (row: { id: string }) => row.id,
      columns: [
        {
          id: 'a',
          header: 'A',
          accessorKey: 'a',
          align: 'start',
        },
        { id: 'b', header: 'B', accessorKey: 'b' },
      ],
      pinnedColumns: { a: 'end' },
    }),
  ],

  'fixture/hooks/table': () => {
    const columns = headless.defineDataTableColumns<{ id: string }>()
    const shown = [
      columns.accessorKey('id', { header: 'Id', meta: { pinned: 'start' } }),
    ]
    const data = Array.from({ length: 200 }, (_, id) => ({ id: String(id) }))
    const table = (name: string, props: Props, inner: string) =>
      vue(
        'GhostDataTable',
        {
          'aria-label': 'Ids',
          data,
          columns: shown,
          getRowId: (row: { id: string }) => row.id,
          columnPinning: { start: ['id'] },
        },
        () => vue(inner, { columns: shown, ...props }),
      )
    return [
      table('table', {}, 'GhostDataTableTable'),
      table(
        'preset',
        { virtualization: { rowHeight: 40, rowHeightMode: 'measured' } },
        'GhostDataTablePreset',
      ),
    ]
  },

  'fixture/hooks/bar-chart': chart('GhostBarChart', {
    series: series(6),
    layout: 'percent',
  }),
  'fixture/hooks/bar-chart-clipped': chart('GhostBarChart', {
    series: stay,
    valueDomain: [0, 50],
    referenceLines: references,
    orientation: 'horizontal',
    layout: 'stacked',
    dir: 'ltr',
  }),
  'fixture/hooks/line-chart': chart('GhostLineChart', {
    series: series(6),
    narrowBelow: 10_000,
    referenceLines: references,
  }),
  'fixture/hooks/line-chart-clipped': chart('GhostLineChart', {
    series: stay,
    yDomain: [0, 50],
    dir: 'ltr',
  }),
  'fixture/hooks/combo-chart': chart('GhostComboChart', {
    label: 'Work',
    points,
    bars: series(6),
    lines: series(6, 30).map((line) => ({ ...line, key: `l-${line.key}` })),
    barLayout: 'stacked',
  }),
  'fixture/hooks/combo-chart-clipped': chart('GhostComboChart', {
    points,
    bars: stay,
    lines: stay.map((line) => ({ ...line, key: 'line' })),
    valueAxis: { domain: [0, 50] },
    dir: 'ltr',
  }),
  'fixture/hooks/scatter-chart': chart('GhostScatterChart', {
    series: names.map((label, index) => ({
      key: label,
      label,
      points: [{ key: 'a', x: index, y: index * 20 }],
    })),
    xLabel: 'x',
    yLabel: 'y',
    xDomain: [0, 6],
    yDomain: [0, 50],
    openedPoint: { seriesKey: 'One', pointKey: 'a' },
  }),
  'fixture/hooks/pie-chart': () =>
    vue('GhostPieChart', {
      label: 'Parts',
      slices: names.map((label) => ({ key: label, label, value: 1 })),
    }),
  'fixture/hooks/bullet-chart': () =>
    vue('GhostBulletChart', {
      label: 'Use',
      max: 5,
      segments: names.map((label) => ({ key: label, label, value: 2 })),
    }),
  'fixture/hooks/heatmaps': () =>
    [1, 2, 3].map((levels) =>
      vue('GhostHeatmap', {
        label: 'Days',
        points: [{ key: 'c', label: 'c' }],
        series: [
          { key: 'r', label: 'r', values: [{ pointKey: 'c', value: 1 }] },
        ],
        thresholds: Array.from({ length: levels - 1 }, (_, at) => at + 1),
        activatable: true,
      }),
    ),
}

const inspectTheSecondPoint: readonly Step[] = [
  focus('[role="gridcell"][tabindex="0"]'),
  keydown('[role="gridcell"][tabindex="0"]', 'ArrowRight'),
  keydown('[role="gridcell"][tabindex="0"]', 'ArrowLeft'),
]

/* jsdom has no layout: a large window with every element in its middle. */
const giveRoomAround: Step = () => {
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(4000)
  vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(4000)
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(
    function (this: Element) {
      return this.tagName === 'BUTTON'
        ? new DOMRect(600, 400, 10, 10)
        : new DOMRect(0, 0, 10, 10)
    },
  )
}

const restore: Step = () => {
  vi.restoreAllMocks()
}

export const hookSteps: Readonly<Record<string, readonly Step[]>> = {
  'fixture/hooks/controls': [
    focus('.code input'),
    pointer('.surface', 'pointerenter'),
  ],
  ...exitSteps,
  // On an example: open the dialog of a board with lanes, and its lane list.
  'board/lanes': [
    click('[data-part="move-button"]'),
    click('[data-board-part="lane-field"] [role="combobox"]'),
  ],
  'fixture/hooks/alert-running': [click('[data-part="confirm"]')],
  'fixture/hooks/placements': [
    giveRoomAround,
    click('#show-popovers'),
    frame,
    restore,
  ],
  'fixture/hooks/combobox': [
    keydown('input', 'ArrowDown'),
    keydown('input', 'ArrowDown'),
  ],
  'fixture/hooks/form-waiting': [click('.send'), click('.check')],
  'fixture/hooks/copy': [
    click('.works'),
    click('.fails'),
    click('.themed-works'),
    click('.themed-fails'),
    click('.folded [data-part="copy"]'),
    click('.refused [data-part="copy"]'),
    click('.folded [data-part="fold-toggle"]'),
    () => {
      vi.unstubAllGlobals()
    },
  ],
  'fixture/hooks/tool-call': [
    click('.approve [data-part="approve"]'),
    click('.reject [data-part="reject"]'),
  ],
  'fixture/hooks/palette': [keydown('input', 'ArrowDown')],
  'fixture/hooks/mention': [write('textarea', '@x')],
  'fixture/hooks/surface': [
    pointer('.tracked-card', 'pointerenter'),
    pointer('.tracked', 'pointerenter'),
  ],
  'fixture/hooks/bar-chart': [
    hoverTheLegend,
    ...inspectTheSecondPoint,
    pointAtAValue,
  ],
  'fixture/hooks/combo-chart': [
    hoverTheLegend,
    ...inspectTheSecondPoint,
    pointAtAValue,
  ],
  'fixture/hooks/bar-chart-clipped': inspectTheSecondPoint,
  'fixture/hooks/combo-chart-clipped': inspectTheSecondPoint,
  'fixture/hooks/line-chart': [hoverTheLegend, pointAtAValue],
  'fixture/hooks/scatter-chart': [hoverTheLegend, pointAtAValue],
  'fixture/hooks/line-chart-clipped': [
    focus('[role="gridcell"][tabindex="0"]'),
    keydown('[role="gridcell"][tabindex="0"]', 'End'),
  ],
  'fixture/hooks/heatmaps': [pointAtACell, forgetTheCell],
  'fixture/hooks/pie-chart': [pointer('[data-part="slice"]', 'pointerenter')],
}
