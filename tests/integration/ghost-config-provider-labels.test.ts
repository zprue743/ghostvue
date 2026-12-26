import { CalendarDate } from '@internationalized/date'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  createSSRApp,
  h,
  nextTick,
  shallowRef,
  type Component,
  type VNode,
} from 'vue'
import { renderToString } from 'vue/server-renderer'

import * as themes from '../../packages/themes/src/index'
import * as headless from '../../packages/vue/src/index'

/*
 * Families whose names were single-string props before they had `messages`
 * (docs/standards/public-api.md#convention-messages), under a provider whose
 * language changes while they are on the screen.
 */

type Options = headless.GhostConfigOptions
type Library = Record<string, unknown>

const { GhostConfigProvider } = headless
const june = (day: number) => new CalendarDate(2024, 6, day)

const translated: Options = {
  locale: 'de-DE',
  dir: 'rtl',
  messages: {
    breadcrumb: { label: 'TRAIL', ellipsis: 'HIDDEN' },
    datePicker: {
      chooseDate: 'DATE',
      selectedDate: (date) => `DATE ${date}`,
      close: 'CLOSE',
      formatHint: 'YEAR-MONTH-DAY',
      parse: (hint) => `NOT A DATE (${hint})`,
      min: (min) => `NOT BEFORE ${min}`,
    },
    navigationShell: { label: 'MAIN', menu: 'OPEN', close: 'SHUT' },
    numberInput: { decrement: 'LESS', increment: 'MORE' },
    pagination: {
      label: 'PAGES',
      first: 'FIRST',
      previous: 'BACK',
      next: 'ON',
      last: 'LAST',
      ellipsis: 'GAP',
      page: (page) => `P${String(page)}`,
    },
    stepper: {
      label: 'STAGES',
      position: (position, count) =>
        `${String(position)} OUT OF ${String(count)}`,
      complete: 'DONE',
      invalid: 'WRONG',
    },
  },
}

const mounted: ReturnType<typeof mount>[] = []

function show(options: () => Options, children: () => VNode[]) {
  mounted.push(
    mount(
      { render: () => h(GhostConfigProvider, options(), children) },
      { attachTo: document.body },
    ),
  )
}

afterEach(() => {
  for (const wrapper of mounted.splice(0)) wrapper.unmount()
  document.body.innerHTML = ''
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

/** Every accessible name and hidden text a screen reader finds, in order. */
function names(): string[] {
  return Array.from(
    document.querySelectorAll(
      '[aria-label], [data-part="position"], [data-part="status"]',
    ),
    (element) =>
      element.getAttribute('aria-label') ?? element.textContent.trim(),
  ).filter(Boolean)
}

const steps = [
  { value: 'dates', label: 'Dates', completed: true },
  { value: 'guests', label: 'Guests', invalid: true },
  { value: 'payment', label: 'Payment' },
]

describe.each([
  ['headless', headless as Library],
  ['themed', themes as Library],
])('names that follow the provider, %s', (_layer, library) => {
  const part = (name: string) => library[name] as Component

  const controls = (own: Record<string, object> = {}) => [
    h(part('GhostBreadcrumb'), own['breadcrumb'], () =>
      h(part('GhostBreadcrumbEllipsis'), own['ellipsis'], () => 'Archive'),
    ),
    h(part('GhostNumberInput'), { id: 'seats', ...own['numberInput'] }),
    h(part('GhostPagination'), {
      pageCount: 9,
      defaultPage: 1,
      ...own['pagination'],
    }),
    h(part('GhostStepper'), {
      steps,
      defaultValue: 'payment',
      ...own['stepper'],
    }),
  ]

  const english = [
    'Breadcrumb',
    'Show more breadcrumb segments',
    'Decrease',
    'Increase',
    'Pagination',
    'First page',
    'Previous page',
    'Page 1',
    'Page 2',
    'More pages',
    'Page 9',
    'Next page',
    'Last page',
    'Steps',
    'Step 1 of 3,',
    ', Completed',
    'Step 2 of 3,',
    ', Has errors',
    'Step 3 of 3,',
  ]

  it('changes every name at runtime, and back', async () => {
    const options = shallowRef<Options>({})
    show(() => options.value, controls)
    expect(names()).toEqual(english)

    options.value = translated
    await nextTick()
    expect(names()).toEqual([
      'TRAIL',
      'HIDDEN',
      'LESS',
      'MORE',
      'PAGES',
      'FIRST',
      'BACK',
      'P1',
      'P2',
      'GAP',
      'P9',
      'ON',
      'LAST',
      'STAGES',
      '1 OUT OF 3,',
      ', DONE',
      '2 OUT OF 3,',
      ', WRONG',
      '3 OUT OF 3,',
    ])

    options.value = {}
    await nextTick()
    expect(names()).toEqual(english)
  })

  it('lets a single-string prop win over messages and the provider', () => {
    show(
      () => translated,
      () =>
        controls({
          breadcrumb: {
            ariaLabel: 'Own trail',
            messages: { label: 'no', ellipsis: 'Own ellipsis message' },
          },
          numberInput: {
            decrementLabel: 'Fewer seats',
            messages: { decrement: 'no', increment: 'More seats' },
          },
          pagination: {
            ariaLabel: 'Orders',
            nextLabel: 'Older',
            getPageLabel: (page: number) => `Orders page ${String(page)}`,
            messages: { next: 'no', previous: 'Newer' },
          },
          stepper: {
            ariaLabel: 'Booking',
            getPositionLabel: (position: number) => `Part ${String(position)}`,
            completeLabel: 'Ready',
            messages: { complete: 'no', invalid: 'Fix this' },
          },
        }),
    )
    expect(names()).toEqual([
      'Own trail',
      'Own ellipsis message',
      'Fewer seats',
      'More seats',
      'Orders',
      'FIRST',
      'Newer',
      'Orders page 1',
      'Orders page 2',
      'GAP',
      'Orders page 9',
      'Older',
      'LAST',
      'Booking',
      'Part 1,',
      ', Ready',
      'Part 2,',
      ', Fix this',
      'Part 3,',
    ])
  })

  it('keeps an override to the members of its own scope', () => {
    show(
      () => translated,
      () => [
        h(
          GhostConfigProvider,
          { messages: { pagination: { next: 'Inner next' } } },
          () => h(part('GhostPagination'), { pageCount: 2 }),
        ),
        h(part('GhostPagination'), { pageCount: 2 }),
      ],
    )
    expect(names().filter((name) => /next|ON|BACK/.test(name))).toEqual([
      'BACK',
      'Inner next',
      'BACK',
      'ON',
    ])
  })

  it('translates the shell in both layouts', async () => {
    let narrow = false
    vi.stubGlobal('matchMedia', () => ({
      matches: !narrow,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }))
    const shell = (open: boolean, panel?: object) => () => [
      h(part('GhostNavigationShell'), { open }, () => [
        h(part('GhostNavigationShellTrigger')),
        h(part('GhostNavigationShellPanel'), panel, () => 'Projects'),
      ]),
    ]
    show(() => translated, shell(false))
    await nextTick()
    expect(document.querySelector('nav')?.ariaLabel).toBe('MAIN')

    narrow = true
    show(() => translated, shell(true, { closeLabel: 'Own close' }))
    await nextTick()
    await nextTick()
    const dialog = document.querySelector('[role="dialog"]')
    expect(dialog?.getAttribute('aria-label')).toBe('MAIN')
    expect(dialog?.querySelector('button')?.textContent).toBe('Own close')
    expect(
      document.querySelectorAll('.ghost-navigation-shell-trigger')[0]
        ?.textContent,
    ).toBe('OPEN')
  })

  it('translates the date picker and an error that is already shown', async () => {
    const options = shallowRef<Options>({})
    show(
      () => options.value,
      () => [
        h(
          part('GhostDatePicker'),
          { defaultValue: june(14), minValue: june(10), today: june(3) },
          () => [
            h(part('GhostDatePickerInput'), { id: 'due' }),
            h(part('GhostDatePickerTrigger')),
            h(part('GhostDatePickerContent'), { portal: false }),
          ],
        ),
      ],
    )
    const input = document.querySelector<HTMLInputElement>('#due')
    const trigger = document.querySelector<HTMLElement>(
      'button[data-part="trigger"]',
    )
    const text = (name: string) =>
      document.querySelector(`[data-part="${name}"]`)?.textContent
    const type = async (value: string) => {
      if (!input) throw new Error('The date input is missing')
      input.value = value
      input.dispatchEvent(new Event('input'))
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))
      await nextTick()
    }

    expect(trigger?.ariaLabel).toMatch(
      /^Choose date, selected date is .*June 14, 2024$/,
    )
    await type('2024-06-02')
    expect(text('error-description')).toBe(
      'Choose a date on or after 2024-06-10',
    )

    options.value = translated
    await nextTick()
    expect(trigger?.ariaLabel).toMatch(/^DATE .*14\. Juni 2024$/)
    expect(text('format-hint')).toBe('YEAR-MONTH-DAY')
    expect(text('error-description')).toBe('NOT BEFORE 2024-06-10')
    expect(input?.validationMessage).toBe('NOT BEFORE 2024-06-10')

    await type('tomorrow')
    expect(text('error-description')).toBe('NOT A DATE (YEAR-MONTH-DAY)')

    trigger?.click()
    await nextTick()
    await nextTick()
    const dialog = document.querySelector('[role="dialog"]')
    expect(dialog?.getAttribute('aria-label')).toBe('DATE')
    expect(
      dialog?.querySelector('[data-part="close"]')?.getAttribute('aria-label'),
    ).toBe('CLOSE')
  })

  it('hydrates the names the server rendered', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const app = () =>
      createSSRApp({
        render: () => h(GhostConfigProvider, translated, () => controls()),
      })
    const host = document.createElement('div')
    document.body.append(host)
    host.innerHTML = await renderToString(app())
    const before = names()
    expect(before).toContain('ON')
    const client = app()
    client.mount(host)
    await nextTick()
    expect(names()).toEqual(before)
    expect(warn).not.toHaveBeenCalled()
    client.unmount()
  })
})

it('gives the date parts of a date and time picker their own text', () => {
  show(
    () => translated,
    () => [
      h(headless.GhostDateTimePicker as Component, null, () => [
        h(headless.GhostDatePickerInput, { 'aria-label': 'Date' }),
        h(headless.GhostDatePickerTrigger),
      ]),
    ],
  )
  expect(names()).toContain('DATE')
})

it('passes the translated text to validationMessage', () => {
  const seen = vi.fn((error: headless.GhostDatePickerError) =>
    error.code === 'external-invalid' ? 'TAKEN' : error.message,
  )
  show(
    () => translated,
    () => [
      h(
        headless.GhostDatePicker,
        {
          defaultValue: june(2),
          minValue: june(10),
          invalid: true,
          validationMessage: seen,
        },
        () => [h(headless.GhostDatePickerInput, { 'aria-label': 'Due' })],
      ),
    ],
  )
  expect(
    document.querySelector('[data-part="error-description"]')?.textContent,
  ).toBe('NOT BEFORE 2024-06-10. TAKEN')
})
