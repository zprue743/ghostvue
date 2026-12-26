import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, reactive, type Component } from 'vue'

import GhostHoverCard from './GhostHoverCard.vue'
import GhostHoverCardContent from './GhostHoverCardContent.vue'
import GhostHoverCardTrigger from './GhostHoverCardTrigger.vue'
import GhostTooltip from './GhostTooltip.vue'
import GhostTooltipContent from './GhostTooltipContent.vue'
import GhostTooltipProvider from './GhostTooltipProvider.vue'
import GhostTooltipTrigger from './GhostTooltipTrigger.vue'

// The root `disabled` of docs/components/tooltip-spec.md#root-disabled, which
// GhostHoverCard shares.

const OPEN_DELAY = 200
const CLOSE_DELAY = 100

const wrappers: VueWrapper[] = []

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  for (const wrapper of wrappers) wrapper.unmount()
  wrappers.length = 0
  vi.useRealTimers()
})

interface RootProps {
  disabled: boolean
  open?: boolean | undefined
  defaultOpen?: boolean
}

interface Fixture {
  props: RootProps
  updates: boolean[]
  clicks: () => number
  trigger: (index?: number) => HTMLElement
}

function mountRoot(
  parts: { root: Component; trigger: Component; content: Component },
  isShared: boolean,
  initial: RootProps,
): Fixture {
  const props = reactive<RootProps>(initial)
  const updates: boolean[] = []
  let clicks = 0
  const delays =
    parts.root === GhostTooltip
      ? { delayDuration: OPEN_DELAY }
      : { openDelay: OPEN_DELAY }

  function renderTrigger(index: number) {
    return h(
      parts.trigger,
      {
        'data-trigger': index,
        'aria-describedby': 'app-help',
        onClick: () => {
          clicks += 1
        },
        ...(isShared ? { triggerValue: String(index) } : {}),
      },
      () => `Trigger ${String(index)}`,
    )
  }

  const wrapper = mount(
    defineComponent({
      setup: () => () =>
        h(
          parts.root,
          {
            ...props,
            ...delays,
            closeDelay: CLOSE_DELAY,
            'onUpdate:open': (open: boolean) => updates.push(open),
          },
          {
            default: () => [
              renderTrigger(0),
              ...(isShared ? [renderTrigger(1)] : []),
              h(parts.content, { id: 'surface' }, () => [
                'Text',
                h('a', { href: '#profile', id: 'inside' }, 'Profile'),
              ]),
            ],
          },
        ),
    }),
    { attachTo: document.body },
  )
  wrappers.push(wrapper)

  return {
    props,
    updates,
    clicks: () => clicks,
    trigger: (index = 0) =>
      wrapper.get<HTMLElement>(`[data-trigger="${String(index)}"]`).element,
  }
}

function surface(): HTMLElement | null {
  return document.querySelector<HTMLElement>('#surface:not([inert])')
}

async function wait(ms: number): Promise<void> {
  vi.advanceTimersByTime(ms)
  await flushPromises()
}

async function enter(target: Element): Promise<void> {
  target.dispatchEvent(new PointerEvent('pointerenter'))
  await flushPromises()
}

async function leave(target: Element): Promise<void> {
  target.dispatchEvent(new PointerEvent('pointerleave'))
  await flushPromises()
}

const tooltip = {
  root: GhostTooltip as Component,
  trigger: GhostTooltipTrigger as Component,
  content: GhostTooltipContent as Component,
}
const hoverCard = {
  root: GhostHoverCard as Component,
  trigger: GhostHoverCardTrigger as Component,
  content: GhostHoverCardContent as Component,
}

describe.each([
  { name: 'GhostTooltip', parts: tooltip, isShared: false },
  { name: 'GhostTooltip with shared triggers', parts: tooltip, isShared: true },
  { name: 'GhostHoverCard', parts: hoverCard, isShared: false },
  {
    name: 'GhostHoverCard with shared triggers',
    parts: hoverCard,
    isShared: true,
  },
])('$name root disabled', ({ parts, isShared }) => {
  it('opens for neither pointer nor focus and leaves the trigger working', async () => {
    const { trigger, clicks, updates } = mountRoot(parts, isShared, {
      disabled: true,
    })
    const element = trigger(isShared ? 1 : 0)

    await enter(element)
    await wait(OPEN_DELAY * 2)
    await leave(element)
    element.focus()
    await wait(OPEN_DELAY * 2)
    element.click()

    expect(surface()).toBeNull()
    expect(updates).toEqual([])
    expect(clicks()).toBe(1)
    expect(document.activeElement).toBe(element)
    expect(element.hasAttribute('disabled')).toBe(false)
    expect(element.hasAttribute('aria-disabled')).toBe(false)
    expect(element.dataset['state']).toBe('closed')
  })

  it('drops a pending open for good', async () => {
    const { props, trigger, updates } = mountRoot(parts, isShared, {
      disabled: false,
    })

    await enter(trigger())
    await wait(OPEN_DELAY / 2)
    props.disabled = true
    await flushPromises()
    props.disabled = false
    await wait(OPEN_DELAY * 2)

    expect(surface()).toBeNull()
    expect(updates).toEqual([])
  })

  it('closes an open surface at once and reports it once', async () => {
    const { props, trigger, updates } = mountRoot(parts, isShared, {
      disabled: false,
    })

    await enter(trigger())
    await wait(OPEN_DELAY)
    expect(surface()).not.toBeNull()

    props.disabled = true
    await flushPromises()
    expect(surface()).toBeNull()
    expect(trigger().getAttribute('aria-describedby')).toBe('app-help')

    await wait(CLOSE_DELAY * 2)
    expect(updates).toEqual([true, false])
  })

  it('waits for a new entry after it is turned back on', async () => {
    const { props, trigger } = mountRoot(parts, isShared, { disabled: true })

    await enter(trigger())
    props.disabled = false
    await wait(OPEN_DELAY * 2)
    expect(surface()).toBeNull()

    await leave(trigger())
    await enter(trigger())
    await wait(OPEN_DELAY)
    expect(surface()).not.toBeNull()
  })

  it('asks once and stays while the parent keeps it open', async () => {
    const { props, updates } = mountRoot(parts, isShared, {
      disabled: false,
      open: true,
    })
    await flushPromises()

    props.disabled = true
    await wait(CLOSE_DELAY * 2)

    expect(updates).toEqual([false])
    expect(surface()).not.toBeNull()
  })

  it('shows what the app opens, and leaving still asks to close it', async () => {
    const { props, trigger, updates } = mountRoot(parts, isShared, {
      disabled: true,
      open: false,
    })
    props.open = true
    await flushPromises()
    expect(surface()).not.toBeNull()

    await enter(trigger())
    await leave(trigger())
    await wait(CLOSE_DELAY)
    expect(updates).toEqual([false])
  })

  it('ignores defaultOpen when it starts disabled', async () => {
    const { props } = mountRoot(parts, isShared, {
      disabled: true,
      defaultOpen: true,
    })
    await flushPromises()
    expect(surface()).toBeNull()

    props.disabled = false
    await wait(OPEN_DELAY * 2)
    expect(surface()).toBeNull()
  })
})

describe('GhostTooltipProvider', () => {
  it('keeps the full delay of the neighbors of a disabled tooltip', async () => {
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(
            GhostTooltipProvider,
            { delayDuration: OPEN_DELAY, skipDelayDuration: 300 },
            () =>
              [true, false].map((disabled, index) =>
                h(GhostTooltip, { disabled }, () => [
                  h(GhostTooltipTrigger, { 'data-trigger': index }),
                  h(GhostTooltipContent, { id: 'surface' }, () => 'Text'),
                ]),
              ),
          ),
      }),
      { attachTo: document.body },
    )
    wrappers.push(wrapper)
    const first = wrapper.get('[data-trigger="0"]').element
    const second = wrapper.get('[data-trigger="1"]').element

    await enter(first)
    await wait(OPEN_DELAY)
    await leave(first)
    await enter(second)
    await wait(OPEN_DELAY - 1)
    expect(surface()).toBeNull()

    await wait(1)
    expect(surface()).not.toBeNull()
  })
})

describe('GhostHoverCard', () => {
  const POPUP_ATTRIBUTES = ['aria-haspopup', 'aria-expanded', 'aria-controls']

  it('announces a popup only while there is one to open', async () => {
    const { props, trigger } = mountRoot(hoverCard, false, {
      disabled: true,
      open: false,
    })
    const present = () =>
      POPUP_ATTRIBUTES.filter((name) => trigger().hasAttribute(name))
    expect(present()).toEqual([])

    props.open = true
    await flushPromises()
    expect(present()).toEqual(POPUP_ATTRIBUTES)
    expect(trigger().getAttribute('aria-expanded')).toBe('true')

    props.open = false
    props.disabled = false
    await flushPromises()
    expect(present()).toEqual(POPUP_ATTRIBUTES)
    expect(trigger().getAttribute('aria-expanded')).toBe('false')
  })

  it.each([false, true])(
    'hands focus inside the card to the trigger when turned on (shared: %s)',
    async (isShared) => {
      const { props, trigger, updates } = mountRoot(hoverCard, isShared, {
        disabled: false,
      })
      trigger().focus()
      await wait(OPEN_DELAY)
      document.querySelector<HTMLElement>('#inside')?.focus()

      props.disabled = true
      await wait(OPEN_DELAY * 2)

      expect(document.activeElement).toBe(trigger())
      expect(surface()).toBeNull()
      expect(updates).toEqual([true, false])
    },
  )
})
