import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { CalendarDate } from '../../packages/vue/src/calendar-public-date'
import PrintPreview, {
  pageWindows,
  planSheets,
  rowsPerPage,
  sheetDayWidth,
} from '../../examples/gantt/print-preview.vue'

/*
 * gantt/print-preview: the range helpers of the Gantt print preview recipe
 * (docs/components/gantt-spec.md#gantt-print-tests, item 6). The example is
 * mounted, the reader's date fields and paper are set, and each sheet's
 * caption range, the shared `--ghost-gantt-day-width` and every printed
 * page's window variables are read back. Layout does not run here, so the
 * header the preview measures is given the worked example's 52px; the
 * browser layout of the same pages is in tests/e2e/gantt-print.spec.ts.
 *
 * Letter leaves a 366px timeline (C = 61 days), A4 432px (C = 72).
 */

const HEADER = 52
const attached: ReturnType<typeof mount>[] = []

beforeEach(() => {
  // jsdom has no layout and reports every box as zero-sized; only the header
  // the preview measures gets a height.
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
    function (this: HTMLElement) {
      return new DOMRect(
        0,
        0,
        0,
        this.dataset['part'] === 'header' ? HEADER : 0,
      )
    },
  )
})

afterEach(() => {
  for (const wrapper of attached) wrapper.unmount()
  attached.length = 0
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

async function openPreview(attachTo: Element = document.body) {
  const wrapper = mount(PrintPreview, { attachTo })
  attached.push(wrapper)
  const opener = wrapper
    .findAll('button')
    .find((button) => button.text() === 'Print preview')
  if (!opener) throw new Error('No Print preview button')
  await opener.trigger('click')
  await flushPromises()
  return wrapper
}

type Wrapper = Awaited<ReturnType<typeof openPreview>>

/** Types an ISO date into a labelled field and commits it on blur. */
async function setDate(wrapper: Wrapper, label: string, text: string) {
  const id = wrapper
    .findAll('label')
    .find((candidate) => candidate.text() === label)
    ?.attributes('for')
  if (!id) throw new Error(`No field labelled ${label}`)
  const input = wrapper.get<HTMLInputElement>(`input[id="${id}"]`)
  await input.setValue(text)
  await input.trigger('blur')
  await flushPromises()
}

async function setRange(wrapper: Wrapper, start: string, finish: string) {
  // Finish first when moving later, so the range never inverts on the way.
  await setDate(wrapper, 'Finish', finish)
  await setDate(wrapper, 'Start', start)
}

async function choosePaper(wrapper: Wrapper, value: 'letter' | 'a4') {
  await wrapper.get(`input[type="radio"][value="${value}"]`).setValue(true)
  await flushPromises()
}

function sheetCaptions(): string[] {
  return [...document.querySelectorAll('.gantt-print-preview__caption')].map(
    (caption) => caption.textContent.replace(/\s+/g, ' ').trim(),
  )
}

interface PrintedPage {
  caption: string
  dayWidth: string
  start: string
  rows: string
}

function printedPages(): PrintedPage[] {
  return [
    ...document.querySelectorAll<HTMLElement>(
      'body > .gantt-print-pages > .gantt-print-page',
    ),
  ].map((page) => ({
    caption:
      page.querySelector('.gantt-print-page__caption')?.textContent ?? '',
    dayWidth: page.style.getPropertyValue('--ghost-gantt-day-width'),
    start: page.style.getPropertyValue('--ghost-gantt-window-start'),
    rows: page.style.getPropertyValue('--ghost-gantt-window-rows'),
  }))
}

/** `start/rows` of each page of the first sheet. */
function windows(): string[] {
  const pages = printedPages()
  const first = pages[0]?.caption.split(' · ')[1]
  return pages
    .filter((page) => page.caption.split(' · ')[1] === first)
    .map((page) => `${page.start}/${page.rows}`)
}

function dayWidths(): Set<string> {
  return new Set(printedPages().map((page) => page.dayWidth))
}

describe('gantt/print-preview example', () => {
  it('opens with the chart range and prints only while open', async () => {
    const wrapper = await openPreview()
    expect(sheetCaptions()).toEqual([
      'Sheet 1 of 1: March 8, 2027 to March 14, 2027, 3 pages',
    ])
    expect(printedPages()).toHaveLength(3)

    const close = wrapper
      .findAll('button')
      .find((button) => button.text() === 'Close')
    await close?.trigger('click')
    await flushPromises()
    expect(document.querySelector('.gantt-print-pages')).toBeNull()
    expect(document.head.textContent).not.toContain('@page')
  })

  it('prints the worked example on two sheets of three pages (Letter)', async () => {
    const wrapper = await openPreview()
    await setRange(wrapper, '2027-04-01', '2027-06-30')

    expect(sheetCaptions()).toEqual([
      'Sheet 1 of 2: April 1, 2027 to May 31, 2027, 3 pages',
      'Sheet 2 of 2: June 1, 2027 to June 30, 2027, 3 pages',
    ])
    expect(dayWidths()).toEqual(new Set(['6px']))
    expect(windows()).toEqual(['0/12', '12/12', '24/6'])
    expect(printedPages().map((page) => page.caption)).toEqual([
      'Release plan · April 1, 2027 to May 31, 2027 · sheet 1 of 2, page 1 of 3',
      'Release plan · April 1, 2027 to May 31, 2027 · sheet 1 of 2, page 2 of 3',
      'Release plan · April 1, 2027 to May 31, 2027 · sheet 1 of 2, page 3 of 3',
      'Release plan · June 1, 2027 to June 30, 2027 · sheet 2 of 2, page 1 of 3',
      'Release plan · June 1, 2027 to June 30, 2027 · sheet 2 of 2, page 2 of 3',
      'Release plan · June 1, 2027 to June 30, 2027 · sheet 2 of 2, page 3 of 3',
    ])
    expect(document.head.textContent).toContain(
      '@page { size: letter landscape; margin: 0.5in; }',
    )
  })

  it('prints the worked example on A4 with the same sheets', async () => {
    const wrapper = await openPreview()
    await setRange(wrapper, '2027-04-01', '2027-06-30')
    await choosePaper(wrapper, 'a4')

    expect(sheetCaptions()).toEqual([
      'Sheet 1 of 2: April 1, 2027 to May 31, 2027, 3 pages',
      'Sheet 2 of 2: June 1, 2027 to June 30, 2027, 3 pages',
    ])
    expect(dayWidths()).toEqual(new Set(['7.08px']))
    expect(windows()).toEqual(['0/11', '11/11', '22/8'])
    expect(document.head.textContent).toContain(
      '@page { size: A4 landscape; margin: 0.5in; }',
    )
  })

  it('puts a one-month range on one sheet', async () => {
    const wrapper = await openPreview()
    await setRange(wrapper, '2027-04-01', '2027-04-30')
    expect(sheetCaptions()).toEqual([
      'Sheet 1 of 1: April 1, 2027 to April 30, 2027, 3 pages',
    ])
    expect(dayWidths()).toEqual(new Set(['12.2px']))
  })

  it('never puts two 31-day months on one Letter sheet', async () => {
    const wrapper = await openPreview()
    await setRange(wrapper, '2027-07-01', '2027-09-30')
    expect(sheetCaptions()).toEqual([
      'Sheet 1 of 2: July 1, 2027 to July 31, 2027, 3 pages',
      'Sheet 2 of 2: August 1, 2027 to September 30, 2027, 3 pages',
    ])
    expect(dayWidths()).toEqual(new Set(['6px']))
  })

  it('counts only the days in range of a first month that starts mid-month', async () => {
    const wrapper = await openPreview()
    await setRange(wrapper, '2027-04-15', '2027-06-30')
    expect(sheetCaptions()).toEqual([
      'Sheet 1 of 2: April 15, 2027 to May 31, 2027, 3 pages',
      'Sheet 2 of 2: June 1, 2027 to June 30, 2027, 3 pages',
    ])
    expect(dayWidths()).toEqual(new Set(['7.78px']))
  })

  it('repeats a class-only local theme host on the print container', async () => {
    // The default theme on a local wrapper, with no theme host on <body>.
    const themeHost = document.createElement('div')
    themeHost.className = 'ghost-theme'
    themeHost.dataset['ghostDensity'] = 'compact'
    document.body.append(themeHost)
    await openPreview(themeHost)

    const container = document.querySelector('body > .gantt-print-pages')
    expect(container?.classList.contains('ghost-theme')).toBe(true)
    expect(container?.hasAttribute('data-ghost-theme')).toBe(false)
    expect(container?.getAttribute('data-ghost-density')).toBe('compact')
  })

  it('repeats the nearest theme host, not an outer data-ghost-theme', async () => {
    const outer = document.createElement('div')
    outer.dataset['ghostTheme'] = 'calm'
    outer.dataset['ghostMode'] = 'dark'
    const inner = document.createElement('div')
    inner.className = 'ghost-theme'
    outer.append(inner)
    document.body.append(outer)
    await openPreview(inner)

    const container = document.querySelector('body > .gantt-print-pages')
    expect(container?.classList.contains('ghost-theme')).toBe(true)
    expect(container?.hasAttribute('data-ghost-theme')).toBe(false)
    expect(container?.getAttribute('data-ghost-mode')).toBe('dark')
  })

  it('repeats a palette host by its data-ghost-theme alone', async () => {
    const themeHost = document.createElement('div')
    themeHost.dataset['ghostTheme'] = 'vibrant'
    document.body.append(themeHost)
    await openPreview(themeHost)

    const container = document.querySelector('body > .gantt-print-pages')
    expect(container?.getAttribute('data-ghost-theme')).toBe('vibrant')
    expect(container?.classList.contains('ghost-theme')).toBe(false)
  })

  it('prints nothing for an inverted range and says why', async () => {
    const wrapper = await openPreview()
    await setDate(wrapper, 'Start', '2027-04-30')
    expect(wrapper.get('[role="alert"]').text()).toBe(
      'Choose a start date on or before the finish date.',
    )
    expect(sheetCaptions()).toEqual([])
    expect(printedPages()).toEqual([])
  })
})

describe('print preview helpers', () => {
  const date = (month: number, day: number) =>
    new CalendarDate(2027, month, day)

  it('prints an empty chart on one page with no window (N = 0)', () => {
    expect(pageWindows(0, 12)).toEqual([null])
    expect(pageWindows(30, 12)).toEqual([
      { start: 0, rows: 12 },
      { start: 12, rows: 12 },
      { start: 24, rows: 6 },
    ])
  })

  it('computes rows per page from the paper, caption, header and row', () => {
    expect(rowsPerPage(720, 32, 52, 52)).toBe(12)
    expect(rowsPerPage(697, 32, 52, 52)).toBe(11)
    expect(rowsPerPage(100, 32, 52, 52)).toBe(1)
  })

  it('splits a month longer than a sheet into whole weeks', () => {
    // C = 20 days: runs of two weeks; the month's last run closes its sheet.
    const sheets = planSheets(date(4, 1), date(5, 10), 120)
    expect(
      sheets.map((sheet) => `${sheet.start.toString()}/${String(sheet.days)}`),
    ).toEqual([
      '2027-04-01/14',
      '2027-04-15/14',
      '2027-04-29/2',
      '2027-05-01/10',
    ])
    expect(sheetDayWidth(sheets, 120, 40)).toBe(8.57)
  })

  it('caps the day width at the maximum', () => {
    const sheets = planSheets(date(4, 1), date(4, 3), 366)
    expect(sheetDayWidth(sheets, 366, 40)).toBe(40)
  })
})
