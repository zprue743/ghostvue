import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { defineComponent, h, nextTick, reactive } from 'vue'
import { afterEach, expect, it, vi } from 'vitest'

import GhostDropdownMenu from './GhostDropdownMenu.vue'
import GhostDropdownMenuContent from './GhostDropdownMenuContent.vue'
import GhostDropdownMenuItem from './GhostDropdownMenuItem.vue'
import GhostDropdownMenuTrigger from './GhostDropdownMenuTrigger.vue'
import GhostSubmenu from './GhostSubmenu.vue'
import GhostSubmenuContent from './GhostSubmenuContent.vue'
import GhostSubmenuTrigger from './GhostSubmenuTrigger.vue'

/*
 * Pointer travel toward an open child (submenu spec, "Pointer travel"). jsdom
 * has no layout, so each test gives the triggers and the open child the
 * rectangles of a real menu and moves a mouse through them in steps on a fake
 * clock. Browser coverage with real layout is in
 * tests/e2e/submenu-pointer-travel.spec.ts.
 *
 * Layout: the triggers are 100 px wide and 20 px tall, stacked from y = 0.
 * First's child sits 40 px to the right (x 140 to 240, y 0 to 100), or 40 px
 * to the left when flipped (x -140 to -40).
 */

interface Row {
  label: string
  disabled?: boolean
  defaultOpen?: boolean
  /** Controlled open state; left out for an uncontrolled submenu. */
  open?: boolean
  nested?: boolean
}

const TRIGGER = { width: 100, height: 20 }
const GAP = 40
const CHILD = { width: 100, height: 100 }

let wrapper: VueWrapper | undefined

afterEach(() => {
  vi.useRealTimers()
  wrapper?.unmount()
  wrapper = undefined
})

function fixture(rows: Row[], events: string[]) {
  const state = reactive({ rows, mounted: true })
  const component = defineComponent({
    setup() {
      return () =>
        state.mounted
          ? h(GhostDropdownMenu, { defaultOpen: true }, () => [
              h(GhostDropdownMenuTrigger, {}, () => 'File actions'),
              h(GhostDropdownMenuContent, { portal: false }, () => [
                h(
                  GhostDropdownMenuItem,
                  { 'data-testid': 'Rename' },
                  () => 'Rename',
                ),
                ...state.rows.map((row) =>
                  h(
                    GhostSubmenu,
                    {
                      key: row.label,
                      defaultOpen: row.defaultOpen ?? false,
                      open: row.open,
                      'onUpdate:open': (open: boolean) =>
                        events.push(`${row.label}:${String(open)}`),
                    },
                    () => [
                      h(
                        GhostSubmenuTrigger,
                        {
                          'data-testid': row.label,
                          disabled: row.disabled ?? false,
                        },
                        () => row.label,
                      ),
                      h(
                        GhostSubmenuContent,
                        { 'data-testid': `${row.label}-content` },
                        () => [
                          h(
                            GhostDropdownMenuItem,
                            {
                              'data-testid': `${row.label}-action`,
                              onSelect: () =>
                                events.push(`${row.label}:select`),
                            },
                            () => `${row.label} action`,
                          ),
                          row.nested
                            ? h(GhostSubmenu, { defaultOpen: true }, () => [
                                h(
                                  GhostSubmenuTrigger,
                                  { 'data-testid': 'Deep' },
                                  () => 'Deep',
                                ),
                                h(
                                  GhostSubmenuContent,
                                  { 'data-testid': 'Deep-content' },
                                  () =>
                                    h(
                                      GhostDropdownMenuItem,
                                      {},
                                      () => 'Deeper',
                                    ),
                                ),
                              ])
                            : null,
                        ],
                      ),
                    ],
                  ),
                ),
              ]),
            ])
          : null
    },
  })
  return { component, state }
}

function element(testId: string): HTMLElement {
  const found = document.querySelector<HTMLElement>(`[data-testid="${testId}"]`)
  if (!found) throw new Error(`Missing ${testId}`)
  return found
}

function expanded(label: string): string | null {
  return element(label).getAttribute('aria-expanded')
}

function place(
  target: HTMLElement,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  target.getBoundingClientRect = () => new DOMRect(x, y, w, h)
}

/** Mounts the fixture and lays out its triggers and any open child. */
async function setup(
  rows: Row[],
  options: { flipped?: boolean } = {},
): Promise<{ events: string[]; state: ReturnType<typeof fixture>['state'] }> {
  const events: string[] = []
  const { component, state } = fixture(rows, events)
  wrapper = mount(component, { attachTo: document.body })
  await flushPromises()
  rows.forEach((row, index) => {
    place(
      element(row.label),
      0,
      index * TRIGGER.height,
      TRIGGER.width,
      TRIGGER.height,
    )
  })
  for (const row of rows.filter((candidate) => candidate.defaultOpen)) {
    const content = element(`${row.label}-content`)
    await vi.waitFor(() => {
      expect(content.hasAttribute('data-placement')).toBe(true)
    })
    const top = rows.indexOf(row) * TRIGGER.height
    place(
      content,
      options.flipped ? -GAP - CHILD.width : TRIGGER.width + GAP,
      top,
      CHILD.width,
      CHILD.height,
    )
  }
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  return { events, state }
}

function pointer(
  type: string,
  target: EventTarget,
  x = 0,
  y = 0,
  pointerType = 'mouse',
) {
  target.dispatchEvent(
    new PointerEvent(type, {
      pointerType,
      clientX: x,
      clientY: y,
      bubbles: type === 'pointermove',
    }),
  )
}

const move = (x: number, y: number) => {
  pointer('pointermove', document, x, y)
}

async function wait(ms: number): Promise<void> {
  await vi.advanceTimersByTimeAsync(ms)
  await nextTick()
}

it('keeps the child open through a slow crossing of the gap', async () => {
  const { events } = await setup([
    { label: 'First', defaultOpen: true },
    { label: 'Second' },
  ])
  pointer('pointerleave', element('First'), 100, 10)
  // 2 px every 100 ms crosses the 40 px gap in two seconds.
  for (let x = 102; x < 140; x += 2) {
    move(x, 10)
    await wait(100)
    expect(expanded('First')).toBe('true')
  }
  pointer('pointerenter', element('First-content'))
  await wait(1000)
  expect(expanded('First')).toBe('true')
  expect(events).toEqual([])
  expect(vi.getTimerCount()).toBe(0)
})

it('keeps a flipped child open through a slow crossing', async () => {
  await setup([{ label: 'First', defaultOpen: true }], { flipped: true })
  pointer('pointerleave', element('First'), 0, 10)
  for (let x = -2; x > -GAP; x -= 2) {
    move(x, 10)
    await wait(100)
    expect(expanded('First')).toBe('true')
  }
  pointer('pointerenter', element('First-content'))
  await wait(1000)
  expect(expanded('First')).toBe('true')
})

it('keeps the child open on the way back to its trigger without reopening', async () => {
  const { events } = await setup([{ label: 'First', defaultOpen: true }])
  pointer('pointerleave', element('First-content'), 140, 10)
  for (let x = 138; x > 100; x -= 2) {
    move(x, 10)
    await wait(100)
    expect(expanded('First')).toBe('true')
  }
  pointer('pointerenter', element('First'))
  await wait(1000)
  expect(expanded('First')).toBe('true')
  expect(events).toEqual([])
})

it('does not open triggers crossed on a diagonal path', async () => {
  const { events } = await setup([
    { label: 'First', defaultOpen: true },
    { label: 'Second' },
    { label: 'Third' },
  ])
  pointer('pointerleave', element('First'), 50, 21)
  pointer('pointerenter', element('Second'), 50, 21)
  // Aim along a straight line at the child's last item. Each sibling trigger
  // lies under the path for more than 90 ms.
  const rowAt = (y: number) => (y < 40 ? 'Second' : y < 60 && 'Third')
  let over: string | false = 'Second'
  let onSecond = 0
  let onThird = 0
  for (let x = 54; x < 140; x += 4) {
    const y = 21 + ((x - 50) * 69) / 90
    const next = x < TRIGGER.width ? rowAt(y) : false
    if (next !== over) {
      if (over) pointer('pointerleave', element(over), x, y)
      if (next) pointer('pointerenter', element(next), x, y)
      over = next
    }
    move(x, y)
    await wait(50)
    if (over === 'Second') onSecond += 50
    if (over === 'Third') onThird += 50
    expect(expanded('Second')).toBe('false')
    expect(expanded('Third')).toBe('false')
    expect(expanded('First')).toBe('true')
  }
  expect(onSecond).toBeGreaterThan(90)
  expect(onThird).toBeGreaterThan(90)
  pointer('pointerenter', element('First-content'))
  await wait(1000)
  expect(expanded('First')).toBe('true')
  expect(events).toEqual([])
})

it('switches after the usual delay once the pointer leaves the path', async () => {
  await setup([{ label: 'First', defaultOpen: true }, { label: 'Second' }])
  pointer('pointerleave', element('First'), 50, 21)
  pointer('pointerenter', element('Second'), 50, 21)
  move(40, 30)
  await wait(89)
  expect(expanded('Second')).toBe('false')
  await wait(1)
  await flushPromises()
  expect(expanded('Second')).toBe('true')
  expect(expanded('First')).toBe('false')
})

it('treats a pointer resting on a sibling inside the area as entering it', async () => {
  await setup([{ label: 'First', defaultOpen: true }, { label: 'Second' }])
  pointer('pointerleave', element('First'), 50, 21)
  pointer('pointerenter', element('Second'), 50, 21)
  move(60, 25)
  await wait(389)
  expect(expanded('Second')).toBe('false')
  expect(expanded('First')).toBe('true')
  await wait(1)
  await flushPromises()
  expect(expanded('Second')).toBe('true')
  expect(expanded('First')).toBe('false')
})

it('closes up to 520 ms after a pointer stops anywhere else on the path', async () => {
  await setup([{ label: 'First', defaultOpen: true }])
  pointer('pointerleave', element('First'), 100, 10)
  await wait(519)
  expect(expanded('First')).toBe('true')
  await wait(1)
  expect(expanded('First')).toBe('false')
})

it('forgives a short slip onto a sibling, even right after leaving the trigger', async () => {
  const { events } = await setup([
    { label: 'First', defaultOpen: true },
    { label: 'Second' },
  ])
  pointer('pointerleave', element('First'), 50, 21)
  pointer('pointerenter', element('Second'), 50, 21)
  move(45, 23)
  await wait(20)
  pointer('pointerleave', element('Second'), 70, 30)
  move(70, 30)
  for (let x = 80; x < 140; x += 10) {
    move(x, 40)
    await wait(100)
  }
  pointer('pointerenter', element('First-content'))
  await wait(1000)
  expect(expanded('First')).toBe('true')
  expect(expanded('Second')).toBe('false')
  expect(events).toEqual([])
})

it('uses the plain grace delay when the child overlaps its trigger', async () => {
  await setup([{ label: 'First', defaultOpen: true }])
  place(element('First-content'), 50, 0, CHILD.width, CHILD.height)
  pointer('pointerleave', element('First'), 50, 21)
  move(52, 24)
  await wait(219)
  expect(expanded('First')).toBe('true')
  await wait(1)
  expect(expanded('First')).toBe('false')
})

it('ignores touch and pen leaving the trigger', async () => {
  await setup([{ label: 'First', defaultOpen: true }])
  pointer('pointerleave', element('First'), 100, 10, 'pen')
  await wait(2000)
  expect(expanded('First')).toBe('true')
})

it('keeps ancestors open while the pointer travels to a grandchild', async () => {
  await setup([{ label: 'First', defaultOpen: true, nested: true }])
  const deep = element('Deep')
  const deepContent = element('Deep-content')
  await vi.waitFor(() => {
    expect(deepContent.hasAttribute('data-placement')).toBe(true)
  })
  place(deep, 140, 20, 100, 20)
  place(deepContent, 280, 20, 100, 100)
  // Leave events run from the trigger out through its menu.
  pointer('pointerleave', deep, 240, 30)
  pointer('pointerleave', element('First-content'), 240, 30)
  for (let x = 244; x < 280; x += 4) {
    move(x, 30)
    await wait(100)
    expect(expanded('First')).toBe('true')
    expect(expanded('Deep')).toBe('true')
  }
  pointer('pointerenter', deepContent)
  await wait(1000)
  expect(expanded('First')).toBe('true')
  expect(expanded('Deep')).toBe('true')
})

it('closes the ancestors left behind once the pointer strays', async () => {
  await setup([{ label: 'First', defaultOpen: true, nested: true }])
  const deep = element('Deep')
  const deepContent = element('Deep-content')
  await vi.waitFor(() => {
    expect(deepContent.hasAttribute('data-placement')).toBe(true)
  })
  place(deep, 140, 20, 100, 20)
  place(deepContent, 280, 20, 100, 100)
  pointer('pointerleave', deep, 240, 30)
  pointer('pointerleave', element('First-content'), 240, 30)
  move(250, 300)
  await wait(219)
  expect(expanded('First')).toBe('true')
  await wait(1)
  expect(expanded('First')).toBe('false')
})

it('lets Escape inside a pressed child close only that child mid-journey', async () => {
  const { events } = await setup([{ label: 'First' }, { label: 'Second' }])
  vi.useRealTimers()
  element('First').click()
  await flushPromises()
  const content = element('First-content')
  await vi.waitFor(() => {
    expect(document.activeElement).toBe(element('First-action'))
  })
  place(content, TRIGGER.width + GAP, 0, CHILD.width, CHILD.height)
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  pointer('pointerleave', element('First'), 100, 10)
  move(110, 10)
  element('First-action').dispatchEvent(
    new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
      cancelable: true,
    }),
  )
  await flushPromises()
  expect(expanded('First')).toBe('false')
  expect(document.activeElement).toBe(element('First'))
  expect(element('Rename').closest('[role="menu"]')).not.toBeNull()
  await wait(1000)
  expect(expanded('First')).toBe('false')
  expect(expanded('Second')).toBe('false')
  expect(events).toEqual(['First:true', 'First:false'])
  expect(vi.getTimerCount()).toBe(0)
})

it('cancels every pending change when a key is pressed mid-journey', async () => {
  await setup([{ label: 'First', defaultOpen: true }, { label: 'Second' }])
  pointer('pointerleave', element('First'), 50, 21)
  pointer('pointerenter', element('Second'), 50, 21)
  move(40, 30)
  expect(vi.getTimerCount()).toBeGreaterThan(0)
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Shift' }))
  expect(vi.getTimerCount()).toBe(0)
  await wait(1000)
  expect(expanded('First')).toBe('true')
  expect(expanded('Second')).toBe('false')
})

it('never opens a crossed trigger that is disabled or removed on the way', async () => {
  const { state } = await setup([
    { label: 'First', defaultOpen: true },
    { label: 'Second' },
    { label: 'Third' },
  ])
  pointer('pointerleave', element('First'), 50, 21)
  pointer('pointerenter', element('Second'), 50, 21)
  move(60, 25)
  const second = state.rows[1]
  if (second) second.disabled = true
  await nextTick()
  await wait(1000)
  await flushPromises()
  expect(expanded('Second')).toBe('false')
  expect(element('Second').getAttribute('aria-disabled')).toBe('true')
  expect(expanded('First')).toBe('false')

  // Reopen First, cross Third, then remove Third mid-journey.
  pointer('pointerenter', element('First'))
  await wait(90)
  await flushPromises()
  expect(expanded('First')).toBe('true')
  vi.useRealTimers()
  await vi.waitFor(() => {
    expect(element('First-content').hasAttribute('data-placement')).toBe(true)
  })
  place(
    element('First-content'),
    TRIGGER.width + GAP,
    0,
    CHILD.width,
    CHILD.height,
  )
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  pointer('pointerleave', element('First'), 50, 41)
  pointer('pointerenter', element('Third'), 50, 41)
  move(60, 45)
  state.rows.splice(2, 1)
  await nextTick()
  await wait(1000)
  await flushPromises()
  expect(document.querySelector('[data-testid="Third"]')).toBeNull()
  expect(expanded('First')).toBe('false')
  expect(vi.getTimerCount()).toBe(0)
})

it.each([
  ['closed by its owner', (row: Row) => (row.open = false)],
  ['disabled', (row: Row) => (row.disabled = true)],
  ['removed', undefined],
])(
  'never opens a crossed sibling after the open submenu is %s mid-journey',
  async (_, change) => {
    const { state, events } = await setup([
      { label: 'First', defaultOpen: true, open: true },
      { label: 'Second' },
    ])
    pointer('pointerleave', element('First'), 50, 21)
    pointer('pointerenter', element('Second'), 50, 21)
    // Off the path onto Second: its 90 ms delay starts.
    move(40, 30)
    await wait(50)
    const first = state.rows[0]
    if (!first) throw new Error('Missing First')
    if (change) change(first)
    else state.rows.splice(0, 1)
    await nextTick()
    await wait(1000)
    await flushPromises()
    expect(expanded('Second')).toBe('false')
    expect(events.filter((event) => event.startsWith('Second'))).toEqual([])
    expect(vi.getTimerCount()).toBe(0)
  },
)

it('still switches to a sibling the pointer rests on after the grace close', async () => {
  await setup([{ label: 'First', defaultOpen: true }, { label: 'Second' }])
  pointer('pointerleave', element('First'), 100, 10)
  // Stopped in the gap: off the way at 300 ms, so First closes at 520 ms.
  // Second, entered at 500 ms, opens at 590 ms on its own delay.
  await wait(500)
  pointer('pointerenter', element('Second'), 50, 30)
  await wait(30)
  await flushPromises()
  expect(expanded('First')).toBe('false')
  expect(expanded('Second')).toBe('false')
  await wait(60)
  await flushPromises()
  expect(expanded('Second')).toBe('true')
})

it('ends the journey when the open trigger is disabled or removed', async () => {
  const removeListener = vi.spyOn(document, 'removeEventListener')
  const { state, events } = await setup([
    { label: 'First', defaultOpen: true },
    { label: 'Second' },
  ])
  pointer('pointerleave', element('First'), 100, 10)
  move(110, 10)
  const first = state.rows[0]
  if (first) first.disabled = true
  await nextTick()
  expect(expanded('First')).toBe('false')
  expect(removeListener).toHaveBeenCalledWith(
    'pointermove',
    expect.any(Function),
    true,
  )
  await wait(1000)
  expect(vi.getTimerCount()).toBe(0)

  state.rows.splice(0, 1)
  await nextTick()
  await wait(1000)
  expect(expanded('Second')).toBe('false')
  expect(events.filter((event) => event.startsWith('Second'))).toEqual([])
  removeListener.mockRestore()
})

it('leaves no listener or timer behind when unmounted mid-journey', async () => {
  const addListener = vi.spyOn(document, 'addEventListener')
  const removeListener = vi.spyOn(document, 'removeEventListener')
  const { state } = await setup([
    { label: 'First', defaultOpen: true },
    { label: 'Second' },
  ])
  const travelTypes = ['pointermove', 'pointerdown', 'keydown']
  const count = (spy: typeof addListener) =>
    spy.mock.calls.filter(([type]) => travelTypes.includes(type)).length
  const before = count(addListener) - count(removeListener)
  pointer('pointerleave', element('First'), 50, 21)
  pointer('pointerenter', element('Second'), 50, 21)
  move(40, 30)
  expect(count(addListener) - count(removeListener)).toBeGreaterThan(before)
  state.mounted = false
  await nextTick()
  await flushPromises()
  expect(vi.getTimerCount()).toBe(0)
  const pointermoves = (spy: typeof addListener) =>
    spy.mock.calls.filter(([type]) => type === 'pointermove').length
  expect(pointermoves(addListener)).toBe(pointermoves(removeListener))
  addListener.mockRestore()
  removeListener.mockRestore()
})

it('adds no listener or timer while a menu is at rest', async () => {
  const addListener = vi.spyOn(document, 'addEventListener')
  await setup([{ label: 'First', defaultOpen: true }])
  expect(
    addListener.mock.calls.filter(([type]) => type === 'pointermove'),
  ).toEqual([])
  expect(vi.getTimerCount()).toBe(0)
  addListener.mockRestore()
})
