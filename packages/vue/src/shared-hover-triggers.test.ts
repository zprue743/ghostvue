import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  computed,
  defineComponent,
  h,
  nextTick,
  provide,
  ref,
  shallowRef,
} from 'vue'

import {
  ghostHoverCardContextKey,
  type GhostHoverCardContext,
} from './ghost-hover-card'

import GhostHoverCard from './GhostHoverCard.vue'
import GhostHoverCardContent from './GhostHoverCardContent.vue'
import GhostHoverCardTrigger from './GhostHoverCardTrigger.vue'
import GhostTooltip from './GhostTooltip.vue'
import GhostTooltipContent from './GhostTooltipContent.vue'
import GhostTooltipProvider from './GhostTooltipProvider.vue'
import GhostTooltipTrigger from './GhostTooltipTrigger.vue'
import { useGhostHoverCard } from './use-ghost-hover-card'

const OPEN_DELAY = 200
const CLOSE_DELAY = 100

const wrappers: VueWrapper[] = []

function mountAttached(component: Parameters<typeof mount>[0]): VueWrapper {
  const wrapper = mount(component, { attachTo: document.body })
  wrappers.push(wrapper)
  return wrapper
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  for (const wrapper of wrappers) wrapper.unmount()
  wrappers.length = 0
  document.body.innerHTML = ''
  vi.restoreAllMocks()
  vi.useRealTimers()
})

function cell(id: string): HTMLElement {
  const element = document.querySelector<HTMLElement>(`[data-cell="${id}"]`)
  if (!element) throw new Error(`No cell ${id}`)
  return element
}

function surface(): HTMLElement | null {
  return document.querySelector<HTMLElement>('[data-part="content"]')
}

/** The slot value the open surface shows, or `null` while there is none. */
function shown(): string | null {
  return surface()?.querySelector('[data-value]')?.textContent ?? null
}

function dispatchPointer(
  type: string,
  target: Element,
  movement?: { x: number; y: number },
): void {
  const event = new MouseEvent(type, { bubbles: type === 'pointermove' })
  if (movement) {
    Object.defineProperties(event, {
      movementX: { value: movement.x },
      movementY: { value: movement.y },
    })
  }
  target.dispatchEvent(event)
}

/** Enters the way a moving pointer does: `pointerenter`, then `pointermove`. */
function enter(target: Element): void {
  dispatchPointer('pointerenter', target)
  dispatchPointer('pointermove', target, { x: 4, y: 0 })
}

function leave(target: Element): void {
  dispatchPointer('pointerleave', target)
}

/** Moves the pointer straight from one element to another. */
function cross(from: Element, to: Element): void {
  leave(from)
  enter(to)
}

/**
 * Focuses like the keyboard. jsdom has no input modality, so the focused host
 * says whether its focus is visible.
 */
function focus(target: HTMLElement, visible = true): void {
  const matches = target.matches.bind(target)
  vi.spyOn(target, 'matches').mockImplementation((selector) =>
    selector === ':focus-visible'
      ? visible && document.activeElement === target
      : matches(selector),
  )
  target.focus()
}

async function wait(ms: number): Promise<void> {
  await vi.advanceTimersByTimeAsync(ms)
  await flushPromises()
}

interface StripOptions {
  root?: Record<string, unknown>
  /** Extra attributes for a cell. */
  cell?: (id: string) => Record<string, unknown>
  ids?: () => readonly string[]
  contentFirst?: boolean
}

function mountCards(options: StripOptions = {}) {
  const updates: boolean[] = []
  const activeValues: (string | undefined)[] = []
  const wrapper = mountAttached(
    defineComponent({
      setup() {
        return () =>
          h(
            GhostHoverCard,
            {
              openDelay: OPEN_DELAY,
              closeDelay: CLOSE_DELAY,
              'onUpdate:open': (open: boolean) => updates.push(open),
              ...options.root,
            },
            {
              default: ({ activeValue }: { activeValue?: string }) => {
                activeValues.push(activeValue)
                const content = h(
                  GhostHoverCardContent,
                  { key: 'content' },
                  {
                    default: ({ value }: { value?: string }) => [
                      h('span', { 'data-value': '' }, value),
                      h('button', { 'data-inside': 'first' }, 'First'),
                      h('button', { 'data-inside': 'last' }, 'Last'),
                    ],
                  },
                )
                const cells = (options.ids?.() ?? ['a', 'b', 'c']).map((id) =>
                  h(
                    GhostHoverCardTrigger,
                    {
                      key: id,
                      triggerValue: id,
                      'data-cell': id,
                      ...options.cell?.(id),
                    },
                    { default: () => id },
                  ),
                )
                return options.contentFirst
                  ? [content, ...cells]
                  : [...cells, content]
              },
            },
          )
      },
    }),
  )
  return { wrapper, updates, activeValues }
}

function mountTooltips(options: StripOptions = {}) {
  const updates: boolean[] = []
  const wrapper = mountAttached(
    defineComponent({
      setup() {
        return () =>
          h(
            GhostTooltip,
            {
              delayDuration: OPEN_DELAY,
              closeDelay: CLOSE_DELAY,
              'onUpdate:open': (open: boolean) => updates.push(open),
              ...options.root,
            },
            {
              default: () => [
                ...(options.ids?.() ?? ['a', 'b', 'c']).map((id) =>
                  h(
                    GhostTooltipTrigger,
                    {
                      key: id,
                      triggerValue: id,
                      'data-cell': id,
                      ...options.cell?.(id),
                    },
                    { default: () => id },
                  ),
                ),
                h(GhostTooltipContent, null, {
                  default: ({ value }: { value?: string }) =>
                    h('span', { 'data-value': '' }, value),
                }),
              ],
            },
          )
      },
    }),
  )
  return { wrapper, updates }
}

function inside(which: 'first' | 'last'): HTMLElement {
  const element = document.querySelector<HTMLElement>(
    `[data-inside="${which}"]`,
  )
  if (!element) throw new Error('The card is not open')
  return element
}

async function openByPointer(id: string): Promise<void> {
  enter(cell(id))
  await wait(OPEN_DELAY)
  expect(shown()).toBe(id)
}

async function openByFocus(id: string): Promise<void> {
  focus(cell(id))
  await wait(OPEN_DELAY)
  expect(shown()).toBe(id)
}

describe('hover card shared by several triggers', () => {
  describe('while closed', () => {
    it('restarts openDelay on each trigger and opens on the held one', async () => {
      const { updates } = mountCards()
      enter(cell('a'))
      await wait(OPEN_DELAY - 50)
      cross(cell('a'), cell('b'))
      await wait(OPEN_DELAY - 50)
      expect(surface()).toBeNull()
      await wait(50)
      expect(shown()).toBe('b')
      expect(updates).toEqual([true])
    })

    it('opens on the last one entered or focused when two are held', async () => {
      mountCards()
      enter(cell('a'))
      focus(cell('b'))
      await wait(OPEN_DELAY)
      expect(shown()).toBe('b')
    })

    it('opens on the trigger still held when the later one is left', async () => {
      mountCards()
      focus(cell('a'))
      enter(cell('b'))
      leave(cell('b'))
      await wait(OPEN_DELAY)
      expect(shown()).toBe('a')
    })

    it('does not open when no trigger is held any more', async () => {
      const { updates } = mountCards()
      enter(cell('a'))
      await wait(OPEN_DELAY - 1)
      leave(cell('a'))
      await wait(OPEN_DELAY * 2)
      expect(updates).toEqual([])
    })
  })

  it('closes instead of moving to a link that was tapped', async () => {
    const { updates } = mountCards({
      cell: (id) => ({ as: 'a', href: `#${id}` }),
    })
    await openByFocus('a')
    cell('b').dispatchEvent(
      new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch' }),
    )
    focus(cell('b'), false)
    await nextTick()
    expect(shown()).toBe('a')
    await wait(CLOSE_DELAY + OPEN_DELAY)
    expect(surface()).toBeNull()
    expect(updates).toEqual([true, false])
  })

  describe('while open, with the keyboard', () => {
    it('moves at once with focus', async () => {
      const { updates } = mountCards()
      await openByFocus('a')
      const element = surface()
      focus(cell('b'))
      await nextTick()
      expect(shown()).toBe('b')
      expect(surface()).toBe(element)
      await wait(CLOSE_DELAY * 5)
      expect(shown()).toBe('b')
      expect(updates).toEqual([true])
    })

    it('waits openDelay for a trigger focused from inside the card', async () => {
      const { updates } = mountCards()
      await openByFocus('a')
      focus(inside('last'))
      focus(cell('b'))
      await wait(CLOSE_DELAY - 1)
      expect(shown()).toBe('a')
      await wait(1)
      expect(updates).toEqual([true, false])
      await wait(OPEN_DELAY - CLOSE_DELAY)
      expect(shown()).toBe('b')
      expect(updates).toEqual([true, false, true])
    })

    it('moves when that openDelay ends before closeDelay', async () => {
      const { updates } = mountCards({
        root: { openDelay: 50, closeDelay: 400 },
      })
      await openByFocus('a')
      focus(inside('last'))
      focus(cell('b'))
      await wait(49)
      expect(shown()).toBe('a')
      await wait(1)
      expect(shown()).toBe('b')
      await wait(1000)
      expect(shown()).toBe('b')
      expect(updates).toEqual([true])
    })

    it('enters no other card when Tab passes triggers faster than both delays', async () => {
      const { updates } = mountCards()
      await openByFocus('a')
      focus(inside('last'))
      focus(cell('b'))
      await wait(30)
      focus(cell('c'))
      await wait(30)
      expect(shown()).toBe('a')
      cell('c').blur()
      // Counted from when focus left the card, not from the last trigger.
      await wait(CLOSE_DELAY - 60)
      expect(updates).toEqual([true, false])
      await wait(OPEN_DELAY * 2)
      expect(updates).toEqual([true, false])
    })

    it('stays when focus goes from the card back to its trigger', async () => {
      const { updates } = mountCards()
      await openByFocus('b')
      focus(inside('first'))
      focus(cell('b'))
      await wait(CLOSE_DELAY * 5)
      expect(shown()).toBe('b')
      expect(updates).toEqual([true])
    })

    it('stays when focus passes a waiting trigger back to the active one', async () => {
      const { updates } = mountCards()
      await openByFocus('b')
      focus(inside('first'))
      focus(cell('a'))
      await wait(30)
      focus(cell('b'))
      await wait(CLOSE_DELAY * 5)
      expect(shown()).toBe('b')
      expect(updates).toEqual([true])
    })

    it('ignores focus that moves within the active trigger', async () => {
      const { updates } = mountCards({
        cell: () => ({ as: 'div', tabindex: 0 }),
      })
      await openByFocus('a')
      cell('a').dispatchEvent(
        new FocusEvent('focusin', { bubbles: true, relatedTarget: cell('a') }),
      )
      await wait(CLOSE_DELAY * 5)
      expect(updates).toEqual([true])
    })
  })

  describe('while open, with the pointer', () => {
    it('moves after closeDelay, counted from leaving the active trigger', async () => {
      const { updates } = mountCards()
      await openByPointer('a')
      leave(cell('a'))
      await wait(40)
      enter(cell('b'))
      await wait(CLOSE_DELAY - 41)
      expect(shown()).toBe('a')
      await wait(1)
      expect(shown()).toBe('b')
      expect(updates).toEqual([true])
    })

    it('follows a slow sweep instead of restarting the count', async () => {
      const { updates } = mountCards()
      await openByPointer('a')
      cross(cell('a'), cell('b'))
      await wait(60)
      cross(cell('b'), cell('c'))
      await wait(40)
      expect(shown()).toBe('c')
      expect(updates).toEqual([true])
    })

    it('stays on its trigger when the pointer crosses others to reach the card', async () => {
      const { updates } = mountCards()
      await openByPointer('a')
      cross(cell('a'), cell('b'))
      await wait(CLOSE_DELAY - 1)
      const content = surface()
      if (!content) throw new Error('closed')
      cross(cell('b'), content)
      await wait(CLOSE_DELAY * 5)
      expect(shown()).toBe('a')
      expect(updates).toEqual([true])
    })

    it('counts again when the pointer leaves the card for a trigger', async () => {
      mountCards()
      await openByPointer('a')
      const content = surface()
      if (!content) throw new Error('closed')
      cross(cell('a'), content)
      await wait(CLOSE_DELAY * 2)
      cross(content, cell('c'))
      await wait(CLOSE_DELAY - 1)
      expect(shown()).toBe('a')
      await wait(1)
      expect(shown()).toBe('c')
    })

    it('stays when the pointer returns to the active trigger in time', async () => {
      const { updates } = mountCards()
      await openByPointer('a')
      cross(cell('a'), cell('b'))
      await wait(CLOSE_DELAY - 1)
      cross(cell('b'), cell('a'))
      await wait(CLOSE_DELAY * 5)
      expect(shown()).toBe('a')
      expect(updates).toEqual([true])
    })

    it('takes the card from a focused trigger, and gives it back when it leaves', async () => {
      const { updates } = mountCards()
      await openByFocus('a')
      enter(cell('b'))
      await wait(CLOSE_DELAY)
      expect(shown()).toBe('b')
      leave(cell('b'))
      await wait(CLOSE_DELAY)
      expect(shown()).toBe('a')
      expect(updates).toEqual([true])
    })

    it('does not go back to focus that is not visible', async () => {
      const { updates } = mountCards()
      enter(cell('a'))
      focus(cell('a'), false)
      await wait(OPEN_DELAY)
      expect(shown()).toBe('a')
      leave(cell('a'))
      await wait(CLOSE_DELAY)
      expect(updates).toEqual([true, false])
    })

    it('never takes the card while focus is inside it', async () => {
      const { updates } = mountCards()
      await openByFocus('a')
      focus(inside('first'))
      enter(cell('b'))
      await wait(CLOSE_DELAY * 5)
      expect(shown()).toBe('a')
      expect(updates).toEqual([true])
      inside('first').blur()
      await wait(CLOSE_DELAY)
      expect(shown()).toBe('b')
    })

    it('closes when the pointer is on no trigger after closeDelay', async () => {
      const { updates } = mountCards()
      await openByPointer('a')
      leave(cell('a'))
      await wait(CLOSE_DELAY)
      expect(updates).toEqual([true, false])
    })
  })

  describe('when a trigger scrolls under a still pointer', () => {
    it('keeps the card, with or without a pointermove that moved by nothing', async () => {
      const { updates } = mountCards()
      await openByFocus('a')
      dispatchPointer('pointerenter', cell('b'))
      dispatchPointer('pointermove', cell('b'), { x: 0, y: 0 })
      await wait(CLOSE_DELAY * 5)
      expect(shown()).toBe('a')
      expect(updates).toEqual([true])
    })

    it('counts the trigger once the pointer moves', async () => {
      mountCards()
      await openByFocus('a')
      dispatchPointer('pointerenter', cell('b'))
      await wait(CLOSE_DELAY * 2)
      dispatchPointer('pointermove', cell('b'), { x: 0, y: 1 })
      await wait(CLOSE_DELAY)
      expect(shown()).toBe('b')
    })

    it('still opens from that trigger after the card has closed', async () => {
      const { updates } = mountCards()
      await openByPointer('a')
      leave(cell('a'))
      dispatchPointer('pointerenter', cell('b'))
      await wait(CLOSE_DELAY)
      expect(updates).toEqual([true, false])
      dispatchPointer('pointermove', cell('b'), { x: 1, y: 0 })
      await wait(OPEN_DELAY)
      expect(shown()).toBe('b')
    })

    it('stops listening once the pointer leaves', async () => {
      mountCards()
      await openByFocus('a')
      dispatchPointer('pointerenter', cell('b'))
      leave(cell('b'))
      dispatchPointer('pointermove', cell('b'), { x: 1, y: 0 })
      await wait(CLOSE_DELAY * 2)
      expect(shown()).toBe('a')
    })

    it('counts it as entered when focus brings the card there', async () => {
      const { updates } = mountCards()
      await openByFocus('a')
      dispatchPointer('pointerenter', cell('b'))
      focus(cell('b'))
      cell('b').blur()
      await wait(CLOSE_DELAY * 5)
      expect(shown()).toBe('b')
      expect(updates).toEqual([true])
    })
  })

  describe('dismissal and unmounting', () => {
    it('closes on Escape and opens again only from a new hover', async () => {
      const { updates } = mountCards()
      await openByPointer('a')
      document.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
      )
      await wait(OPEN_DELAY * 2)
      expect(updates).toEqual([true, false])
      cross(cell('a'), cell('b'))
      await wait(OPEN_DELAY)
      expect(shown()).toBe('b')
    })

    it('returns focus from the card to its trigger on Escape, and stays closed', async () => {
      const { updates } = mountCards()
      await openByPointer('b')
      inside('last').focus()
      leave(cell('b'))
      document.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
      )
      expect(document.activeElement).toBe(cell('b'))
      await wait(OPEN_DELAY * 2)
      expect(updates).toEqual([true, false])
      expect(document.activeElement).toBe(cell('b'))
      // The next hover works as usual.
      enter(cell('a'))
      await wait(OPEN_DELAY)
      expect(shown()).toBe('a')
    })

    it('treats a press on any trigger as inside, and elsewhere as outside', async () => {
      const { updates } = mountCards()
      await openByPointer('a')
      const press = () => new Event('pointerdown', { bubbles: true })
      cell('c').dispatchEvent(press())
      expect(updates).toEqual([true])
      document.body.dispatchEvent(press())
      expect(updates).toEqual([true, false])
    })

    it('closes without exit motion when the active trigger unmounts', async () => {
      const ids = shallowRef(['a', 'b', 'c'])
      const { updates } = mountCards({ ids: () => ids.value })
      await openByPointer('b')
      const element = surface()
      if (!element) throw new Error('closed')
      // A running animation would keep the surface mounted.
      element.getAnimations = () => {
        throw new Error('The exit motion was measured')
      }
      ids.value = ['a', 'c']
      await nextTick()
      expect(updates).toEqual([true, false])
      expect(surface()).toBeNull()
    })

    it('stays open when another trigger unmounts, held or not', async () => {
      const ids = shallowRef(['a', 'b', 'c'])
      const { updates } = mountCards({ ids: () => ids.value })
      await openByFocus('a')
      enter(cell('b'))
      ids.value = ['a']
      await wait(CLOSE_DELAY * 5)
      expect(shown()).toBe('a')
      expect(updates).toEqual([true])
    })

    it('drops a pending open when its trigger unmounts', async () => {
      const ids = shallowRef(['a', 'b'])
      const { updates } = mountCards({ ids: () => ids.value })
      enter(cell('b'))
      ids.value = ['a']
      await wait(OPEN_DELAY * 2)
      expect(updates).toEqual([])
    })

    it('reports nothing and leaves no timer when the root unmounts', async () => {
      const { wrapper, updates } = mountCards()
      await openByPointer('a')
      cross(cell('a'), cell('b'))
      wrapper.unmount()
      expect(vi.getTimerCount()).toBe(0)
      expect(updates).toEqual([true])
    })

    it('never holds a disabled trigger', async () => {
      const disabled = ref('b')
      const { updates } = mountCards({
        cell: (id) => ({ as: 'div', disabled: id === disabled.value }),
      })
      enter(cell('b'))
      await wait(OPEN_DELAY)
      expect(updates).toEqual([])
      leave(cell('b'))
      await openByPointer('a')
      disabled.value = 'a'
      await wait(CLOSE_DELAY)
      expect(updates).toEqual([true, false])
    })
  })

  describe('open state from the app', () => {
    it('opens on the first registered trigger', async () => {
      mountCards({ root: { defaultOpen: true } })
      await flushPromises()
      expect(shown()).toBe('a')
      expect(cell('a').getAttribute('aria-expanded')).toBe('true')
    })

    it('goes back to the first trigger when the app opens it again', async () => {
      const open = ref(false)
      mountCards({
        root: {
          get open() {
            return open.value
          },
          'onUpdate:open': (next: boolean) => {
            open.value = next
          },
        },
      })
      await openByPointer('c')
      leave(cell('c'))
      await wait(CLOSE_DELAY)
      expect(surface()).toBeNull()
      open.value = true
      await wait(0)
      expect(shown()).toBe('a')
    })

    it('asks a parent that ignores it again, and changes nothing meanwhile', async () => {
      const { updates } = mountCards({ root: { open: false } })
      enter(cell('b'))
      await wait(OPEN_DELAY)
      expect(updates).toEqual([true])
      expect(surface()).toBeNull()
      expect(cell('b').getAttribute('aria-expanded')).toBe('false')
      cross(cell('b'), cell('c'))
      await wait(OPEN_DELAY)
      expect(updates).toEqual([true, true])
    })

    it('falls back to the first trigger when a parent keeps it open past its trigger', async () => {
      const ids = shallowRef(['a', 'b', 'c'])
      const { updates } = mountCards({
        root: { open: true },
        ids: () => ids.value,
      })
      await wait(0)
      focus(cell('b'))
      await wait(0)
      expect(shown()).toBe('b')
      ids.value = ['a', 'c']
      await wait(0)
      expect(updates).toEqual([false])
      expect(shown()).toBe('a')
    })
  })

  describe('attributes and slots', () => {
    it('marks only the active trigger, and names the card by it', async () => {
      mountCards({ cell: (id) => (id === 'c' ? { id: 'own-id' } : {}) })
      const closed = {
        'aria-haspopup': 'dialog',
        'aria-expanded': 'false',
        'aria-controls': null,
        'data-state': 'closed',
      }
      const read = (id: string) =>
        Object.fromEntries(
          Object.keys(closed).map((name) => [
            name,
            cell(id).getAttribute(name),
          ]),
        )
      expect(['a', 'b', 'c'].map(read)).toEqual([closed, closed, closed])
      expect(new Set(['a', 'b', 'c'].map((id) => cell(id).id)).size).toBe(3)
      expect(cell('c').id).toBe('own-id')

      await openByFocus('a')
      const contentId = surface()?.id
      const opened = {
        ...closed,
        'aria-expanded': 'true',
        'aria-controls': contentId,
        'data-state': 'open',
      }
      expect(['a', 'b', 'c'].map(read)).toEqual([opened, closed, closed])
      expect(surface()?.getAttribute('aria-labelledby')).toBe(cell('a').id)

      focus(cell('c'))
      await nextTick()
      expect(['a', 'b', 'c'].map(read)).toEqual([closed, closed, opened])
      expect(surface()?.getAttribute('aria-labelledby')).toBe('own-id')
      expect(surface()?.getAttribute('data-state')).toBe('open')
    })

    it('passes activeValue only while open', async () => {
      const { activeValues } = mountCards()
      expect(activeValues.at(-1)).toBeUndefined()
      await openByFocus('a')
      expect(activeValues.at(-1)).toBe('a')
      focus(cell('b'))
      await nextTick()
      expect(activeValues.at(-1)).toBe('b')
      cell('b').blur()
      await wait(CLOSE_DELAY)
      expect(activeValues.at(-1)).toBeUndefined()
    })

    it('keeps the value while the exit motion runs', async () => {
      const { updates } = mountCards()
      await openByPointer('b')
      const element = surface()
      if (!element) throw new Error('closed')
      let finish = (): void => undefined
      const finished = new Promise<void>((resolve) => {
        finish = resolve
      })
      element.getAnimations = () => [
        {
          effect: {
            target: element,
            getTiming: () => ({ duration: 1000, iterations: 1 }),
          },
          playState: 'running',
          playbackRate: 1,
          finished,
        } as unknown as Animation,
      ]
      leave(cell('b'))
      await wait(CLOSE_DELAY)
      expect(updates).toEqual([true, false])
      expect(surface()?.getAttribute('data-state')).toBe('closed')
      expect(shown()).toBe('b')
      finish()
      await wait(0)
      expect(surface()).toBeNull()
    })

    it('follows a triggerValue that changes while open', async () => {
      const suffix = ref('')
      mountCards({ cell: (id) => ({ triggerValue: `${id}${suffix.value}` }) })
      await openByFocus('a')
      suffix.value = '-renamed'
      await nextTick()
      expect(shown()).toBe('a-renamed')
    })

    it('leaves triggerValue out of the DOM and a host value on it', () => {
      mountCards({ cell: (id) => ({ type: 'submit', value: `post-${id}` }) })
      expect(cell('a').getAttribute('value')).toBe('post-a')
      expect(cell('a').outerHTML).not.toMatch(/trigger-?value/i)
    })

    it('stays visible while it moves', async () => {
      mountCards()
      await openByFocus('a')
      expect(surface()?.style.visibility).toBe('')
      const seen: string[] = []
      const observer = new MutationObserver(() => {
        seen.push(surface()?.style.visibility ?? 'gone')
      })
      observer.observe(document.body, {
        attributes: true,
        childList: true,
        subtree: true,
      })
      focus(cell('b'))
      await nextTick()
      seen.push(surface()?.style.visibility ?? 'gone')
      await flushPromises()
      observer.disconnect()
      expect(new Set(seen)).toEqual(new Set(['']))
    })
  })
})

describe('tooltip shared by several triggers', () => {
  it('moves at once with the pointer and with focus', async () => {
    const { updates } = mountTooltips()
    enter(cell('a'))
    await wait(OPEN_DELAY)
    expect(shown()).toBe('a')
    const element = surface()
    cross(cell('a'), cell('b'))
    await nextTick()
    expect(shown()).toBe('b')
    focus(cell('c'))
    await nextTick()
    expect(shown()).toBe('c')
    expect(surface()).toBe(element)
    expect(updates).toEqual([true])
  })

  it('describes only the active trigger and keeps consumer ids', async () => {
    mountTooltips({ cell: (id) => ({ 'aria-describedby': `hint-${id}` }) })
    const described = () =>
      ['a', 'b'].map((id) => cell(id).getAttribute('aria-describedby'))
    expect(described()).toEqual(['hint-a', 'hint-b'])
    focus(cell('a'))
    await wait(OPEN_DELAY)
    const contentId = surface()?.id ?? ''
    expect(described()).toEqual([`hint-a ${contentId}`, 'hint-b'])
    focus(cell('b'))
    await nextTick()
    expect(described()).toEqual(['hint-a', `hint-b ${contentId}`])
    expect(cell('b').hasAttribute('aria-expanded')).toBe(false)
  })

  it('stays open under the pointer, and closes after closeDelay', async () => {
    const { updates } = mountTooltips()
    enter(cell('a'))
    await wait(OPEN_DELAY)
    const content = surface()
    if (!content) throw new Error('closed')
    cross(cell('a'), content)
    await wait(CLOSE_DELAY * 5)
    expect(shown()).toBe('a')
    leave(content)
    await wait(CLOSE_DELAY)
    expect(updates).toEqual([true, false])
  })

  it('does not go back to a clicked trigger', async () => {
    const { updates } = mountTooltips()
    enter(cell('a'))
    await wait(OPEN_DELAY)
    focus(cell('a'), false)
    cross(cell('a'), cell('b'))
    leave(cell('b'))
    await wait(CLOSE_DELAY)
    expect(updates).toEqual([true, false])
  })

  it('with disableHoverableContent, closes at once but still moves', async () => {
    const { updates } = mountTooltips({
      root: { disableHoverableContent: true },
    })
    enter(cell('a'))
    await wait(OPEN_DELAY)
    cross(cell('a'), cell('b'))
    await wait(0)
    expect(shown()).toBe('b')
    expect(updates).toEqual([true])
    leave(cell('b'))
    await wait(0)
    expect(updates).toEqual([true, false])
  })

  it('counts as one tooltip in a provider', async () => {
    const shared: boolean[] = []
    const other: boolean[] = []
    mountAttached(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostTooltipProvider,
              { delayDuration: 80 },
              {
                default: () => [
                  h(
                    GhostTooltip,
                    { 'onUpdate:open': (open: boolean) => shared.push(open) },
                    {
                      default: () => [
                        ...['a', 'b'].map((id) =>
                          h(GhostTooltipTrigger, {
                            key: id,
                            triggerValue: id,
                            'data-cell': id,
                          }),
                        ),
                        h(GhostTooltipContent, null, {
                          default: ({ value }: { value?: string }) =>
                            h('span', { 'data-value': '' }, value),
                        }),
                      ],
                    },
                  ),
                  h(
                    GhostTooltip,
                    { 'onUpdate:open': (open: boolean) => other.push(open) },
                    {
                      default: () => [
                        h(GhostTooltipTrigger, { 'data-cell': 'other' }),
                        h(GhostTooltipContent),
                      ],
                    },
                  ),
                ],
              },
            )
        },
      }),
    )
    enter(cell('a'))
    await wait(80)
    expect(shown()).toBe('a')
    cross(cell('a'), cell('b'))
    await wait(0)
    expect(shown()).toBe('b')
    expect(shared).toEqual([true])
    cross(cell('b'), cell('other'))
    await wait(0)
    expect(other).toEqual([true])
    expect(shared).toEqual([true, false])
  })
})

describe('one trigger, or a mix', () => {
  let warnings: string[]

  beforeEach(() => {
    warnings = []
    vi.spyOn(console, 'warn').mockImplementation((message: unknown) => {
      warnings.push(String(message))
    })
  })

  function mountTriggers(triggers: () => Record<string, unknown>[]) {
    return mountAttached(
      defineComponent({
        setup: () => () =>
          h(
            GhostHoverCard,
            { openDelay: OPEN_DELAY },
            {
              default: () => [
                ...triggers().map((props) => h(GhostHoverCardTrigger, props)),
                h(GhostHoverCardContent, null, {
                  default: ({ value }: { value?: string }) =>
                    h('span', { 'data-value': '' }, String(value)),
                }),
              ],
            },
          ),
      }),
    )
  }

  it.each([
    ['neither has', [{ key: 1 }, { key: 2 }]],
    ['one has', [{ key: 1 }, { key: 2, triggerValue: 'b' }]],
  ])('warns once when %s a triggerValue', async (_, triggers) => {
    const tick = ref(0)
    mountTriggers(() => (tick.value, triggers))
    await nextTick()
    tick.value += 1
    await nextTick()
    expect(warnings).toEqual([
      expect.stringMatching(/GHOST160.*GhostHoverCard has more/),
    ])
  })

  it('does not warn for shared triggers, or when v-if swaps the only trigger', async () => {
    const key = ref(1)
    mountTriggers(() => [{ key: key.value }])
    mountTriggers(() => [
      { key: 'a', triggerValue: 'a' },
      { key: 'b', triggerValue: 'b' },
    ])
    await nextTick()
    key.value = 2
    await nextTick()
    await nextTick()
    expect(warnings).toEqual([])
  })

  it('gives a trigger without triggerValue an undefined slot value and its aria-controls', async () => {
    mountTriggers(() => [{ 'data-cell': 'only' }])
    expect(cell('only').hasAttribute('aria-controls')).toBe(true)
    enter(cell('only'))
    await wait(OPEN_DELAY)
    expect(shown()).toBe('undefined')
  })

  it.each([
    ['button', {}],
    ['component', { as: defineComponent(() => () => h('button')) }],
    ['link', { as: 'a', href: '#x' }],
    ['other element', { as: 'div' }],
  ])('lets a consumer tabindex win on a %s', (_, props) => {
    mountTriggers(() => [{ 'data-cell': 'only', tabindex: -1, ...props }])
    expect(cell('only').getAttribute('tabindex')).toBe('-1')
  })
})

it('acts as the only trigger under a context without sharedTriggers', () => {
  const notifyTriggerPointerEnter = vi.fn()
  const setTriggerRegistered = vi.fn()
  const Provider = defineComponent({
    setup() {
      const api = useGhostHoverCard({})
      const noop = (): void => undefined
      // An app that provided this context before triggers could be shared.
      const context: GhostHoverCardContext = {
        isOpen: api.isOpen,
        closeDelay: computed(() => 0),
        closeOnEscape: computed(() => true),
        cancelClose: noop,
        hideImmediate: noop,
        notifyTriggerPointerEnter,
        notifyTriggerPointerLeave: noop,
        notifyTriggerFocusIn: noop,
        notifyTriggerFocusOut: noop,
        notifyContentPointerEnter: noop,
        notifyContentPointerLeave: noop,
        notifyContentFocusIn: noop,
        notifyContentFocusOut: noop,
        defaultTriggerId: api.triggerId,
        defaultContentId: api.contentId,
        triggerId: api.triggerId,
        contentId: api.contentId,
        triggerRegistered: ref(false),
        triggerElement: shallowRef(null),
        contentElement: shallowRef(null),
        setTriggerElement: noop,
        setContentElement: noop,
        setTriggerId: noop,
        setTriggerRegistered,
        setContentId: noop,
      }
      provide(ghostHoverCardContextKey, context)
      return () =>
        h(GhostHoverCardTrigger, { triggerValue: 'a', 'data-cell': 'a' })
    },
  })
  mountAttached(Provider)
  enter(cell('a'))
  expect(setTriggerRegistered).toHaveBeenCalledWith(true)
  expect(notifyTriggerPointerEnter).toHaveBeenCalledTimes(1)
})
