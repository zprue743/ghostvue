import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, reactive } from 'vue'

import type { GhostDataTableColumnResizerProps } from './ghost-data-table-column-resizer'
import GhostDataTableColumnResizer from './GhostDataTableColumnResizer.vue'

/*
 * The column handle alone, in the header row it reads (DataTable spec "Column
 * widths and pins"). jsdom has no layout, so each header reports a width
 * here. Real drags are in tests/e2e/ghost-data-table-widths.spec.ts.
 */

const drawn: Record<string, number> = { name: 120.254, owner: 90, total: 80 }

let mounted: { unmount: () => void }[] = []
let frames: FrameRequestCallback[] = []

beforeEach(() => {
  let captured: number | undefined
  Object.assign(HTMLElement.prototype, {
    setPointerCapture: (id: number) => (captured = id),
    releasePointerCapture: () => (captured = undefined),
    hasPointerCapture: (id: number) => captured === id,
  })
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) =>
    frames.push(callback),
  )
  vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {
    frames = []
  })
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
    function (this: HTMLElement) {
      return new DOMRect(0, 0, drawn[this.dataset['columnId'] ?? ''] ?? 0, 20)
    },
  )
})

afterEach(() => {
  for (const wrapper of mounted) wrapper.unmount()
  mounted = []
  frames = []
  vi.restoreAllMocks()
})

function setup(
  initial: Partial<GhostDataTableColumnResizerProps> = {},
  header: Record<string, unknown> = {},
) {
  const props = reactive<GhostDataTableColumnResizerProps>({
    columnId: 'name',
    label: 'Width of Name',
    ...initial,
  })
  const widths: Record<string, number>[] = []
  const ends: unknown[] = []
  const wrapper = mount(
    defineComponent({
      setup: () => () =>
        h('table', [
          h('thead', [
            h('tr', [
              h('th'),
              h('th', { 'data-column-id': 'name', ...header }, [
                h(GhostDataTableColumnResizer, {
                  ...props,
                  'onUpdate:widths': (next: Record<string, number>) =>
                    widths.push(next),
                  onResizeEnd: (event: unknown) => ends.push(event),
                }),
              ]),
              h('th', { 'data-column-id': 'owner' }),
              h('th', { 'data-column-id': 'total' }),
            ]),
          ]),
        ]),
    }),
    { attachTo: document.body },
  )
  mounted.push(wrapper)
  const handle = wrapper.get<HTMLElement>('[role=separator]')
  return {
    props,
    widths,
    ends,
    handle,
    now: () => handle.attributes('aria-valuenow'),
    press: (key: string, init: KeyboardEventInit = {}) =>
      handle.trigger('keydown', { key, ...init }),
  }
}

function pointer(
  target: EventTarget,
  type: string,
  init: PointerEventInit = {},
): void {
  target.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      button: 0,
      pointerId: 1,
      isPrimary: true,
      ...init,
    }),
  )
}

function runFrame(): Promise<void> {
  for (const callback of frames.splice(0)) callback(0)
  return nextTick()
}

describe('GhostDataTableColumnResizer', () => {
  it('names the separator and reports the drawn width until there is a stored one', async () => {
    const { handle, props } = setup({
      min: 60,
      max: 400,
      valueText: (width) => `${String(width)} px wide`,
    })
    await nextTick()
    expect(handle.attributes()).toMatchObject({
      'data-part': 'column-resizer',
      'aria-label': 'Width of Name',
      'aria-orientation': 'vertical',
      'aria-valuenow': '120',
      'aria-valuemin': '60',
      'aria-valuemax': '400',
      'aria-valuetext': '120 px wide',
      tabindex: '0',
    })
    props.widths = { name: 200 }
    await nextTick()
    expect(handle.attributes('aria-valuenow')).toBe('200')
    // A layout reset gives the width back to the browser.
    props.widths = undefined
    await nextTick()
    expect(handle.attributes('aria-valuenow')).toBe('120')
  })

  it('emits the drawn width of every column with the first one, and new records after', async () => {
    const stored = Object.freeze({ hidden: 70, owner: 100 })
    const { press, widths, ends, props } = setup({ widths: stored })
    await press('ArrowRight')
    expect(widths).toEqual([{ hidden: 70, name: 136, owner: 100, total: 80 }])
    expect(ends).toEqual([{ columnId: 'name', width: 136 }])

    props.widths = widths[0]
    await nextTick()
    await press('ArrowLeft')
    expect(widths[1]).toEqual({ hidden: 70, name: 120, owner: 100, total: 80 })
    expect(widths[1]).not.toBe(widths[0])
  })

  it('steps by `step`, stays within its limits and emits nothing at them', async () => {
    const { press, widths, ends, now } = setup({ min: 100, max: 150, step: 40 })
    await press('ArrowRight')
    await press('ArrowRight')
    expect(now()).toBe('150')
    expect(widths).toHaveLength(1)
    await press('Home')
    await press('Home')
    await press('ArrowLeft')
    expect(now()).toBe('100')
    await press('End')
    expect(ends.map((end) => (end as { width: number }).width)).toEqual([
      150, 100, 150,
    ])
  })

  it('never shrinks a column that is wider than `max` with a key that widens', async () => {
    const { press, widths } = setup({ widths: { name: 500 }, max: 300 })
    await press('ArrowRight')
    expect(widths).toEqual([])
    await press('ArrowLeft')
    expect(widths[0]?.['name']).toBe(300)
  })

  it('leaves other keys, modifiers and handled keys alone', async () => {
    const { press, widths, handle } = setup()
    for (const key of ['Enter', ' ', 'ArrowUp', 'Escape', 'a']) {
      const event = new KeyboardEvent('keydown', { key, cancelable: true })
      handle.element.dispatchEvent(event)
      expect(event.defaultPrevented, key).toBe(false)
    }
    await press('ArrowRight', { ctrlKey: true })
    await press('ArrowRight', { altKey: true })
    await press('ArrowRight', { metaKey: true })
    expect(widths).toEqual([])
  })

  it.each([
    ['ltr', 'start', 136],
    ['ltr', 'end', 104],
    ['rtl', 'start', 104],
    ['rtl', 'end', 136],
  ])('follows the handle in %s at the %s', async (dir, side, width) => {
    const { press, widths } = setup({}, { dir, 'data-pinned': side })
    await press('ArrowRight')
    expect(widths[0]?.['name']).toBe(width)
  })

  it('emits once per frame while dragging, and one end', async () => {
    const { handle, widths, ends } = setup()
    pointer(handle.element, 'pointerdown', { clientX: 500 })
    await nextTick()
    expect(handle.attributes('data-dragging')).toBe('')
    pointer(handle.element, 'pointermove', { clientX: 510 })
    pointer(handle.element, 'pointermove', { clientX: 530 })
    await runFrame()
    expect(widths.map((entry) => entry['name'])).toEqual([150])
    pointer(handle.element, 'pointerup', { clientX: 540 })
    await nextTick()
    expect(widths.map((entry) => entry['name'])).toEqual([150, 160])
    expect(ends).toEqual([{ columnId: 'name', width: 160 }])
    expect(handle.attributes('data-dragging')).toBeUndefined()
  })

  it('emits nothing for a press, and no end for a drag back to where it began', async () => {
    const { handle, widths, ends } = setup({ widths: { name: 120.25 } })
    pointer(handle.element, 'pointerdown', { clientX: 500 })
    pointer(handle.element, 'pointerup', { clientX: 500 })
    expect(widths).toEqual([])

    pointer(handle.element, 'pointerdown', { clientX: 500 })
    pointer(handle.element, 'pointermove', { clientX: 540 })
    await runFrame()
    pointer(handle.element, 'pointerup', { clientX: 500 })
    expect(widths.at(-1)?.['name']).toBe(120.25)
    expect(ends).toEqual([])
  })

  it.each([
    ['a bound record', { owner: 100 }],
    ['no record', undefined],
  ])('returns to %s on Escape', async (_name, stored) => {
    const { handle, widths, ends, now } = setup({ widths: stored })
    await nextTick()
    const before = now()
    const outside = vi.fn()
    document.addEventListener('keydown', outside)
    pointer(handle.element, 'pointerdown', { clientX: 500 })
    pointer(handle.element, 'pointermove', { clientX: 540 })
    await runFrame()
    await handle.trigger('keydown', { key: 'Escape' })
    pointer(handle.element, 'pointerup', { clientX: 540 })
    await runFrame()
    document.removeEventListener('keydown', outside)

    expect(widths).toHaveLength(2)
    expect(widths[1]).toEqual(stored ?? {})
    expect(now()).toBe(before)
    expect(ends).toEqual([])
    // A dialog around the table stays open.
    expect(outside).not.toHaveBeenCalled()
  })

  it('takes a running drag back when it gets disabled', async () => {
    const { handle, props, widths, ends, press } = setup()
    pointer(handle.element, 'pointerdown', { clientX: 500 })
    pointer(handle.element, 'pointermove', { clientX: 540 })
    await runFrame()
    props.disabled = true
    await nextTick()
    expect(widths.at(-1)).toEqual({})
    expect(ends).toEqual([])
    expect(handle.attributes()).toMatchObject({
      'aria-disabled': 'true',
      'data-disabled': '',
    })
    expect(handle.attributes('tabindex')).toBeUndefined()

    const count = widths.length
    await press('ArrowRight')
    pointer(handle.element, 'pointerdown', { clientX: 500 })
    pointer(handle.element, 'pointerup', { clientX: 540 })
    expect(widths).toHaveLength(count)
  })

  it('warns outside a header cell', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    mounted.push(
      mount(GhostDataTableColumnResizer, {
        props: { columnId: 'name', label: 'Width of Name' },
      }),
    )
    expect(warn).toHaveBeenCalledTimes(1)
    expect(String(warn.mock.calls[0]?.[0])).toContain('GHOST072')
  })

  it('takes the tabindex of a grid, but is never a Tab stop when disabled', async () => {
    const wrapper = mount(GhostDataTableColumnResizer, {
      props: { columnId: 'name', label: 'Width of Name' },
      attrs: { tabindex: -1, class: 'own', 'aria-label': 'Own name' },
      attachTo: document.body,
    })
    mounted.push(wrapper)
    expect(wrapper.attributes()).toMatchObject({
      tabindex: '-1',
      class: 'ghost-data-table-column-resizer own',
      'aria-label': 'Own name',
    })
    await wrapper.setProps({ disabled: true })
    expect(wrapper.attributes('tabindex')).toBeUndefined()
  })
})
