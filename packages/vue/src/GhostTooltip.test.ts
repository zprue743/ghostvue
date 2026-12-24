import type * as FloatingDom from '@floating-ui/dom'
import { flushPromises, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import GhostButton from './GhostButton.vue'
import GhostDialog from './GhostDialog.vue'
import GhostDialogContent from './GhostDialogContent.vue'
import GhostPopover from './GhostPopover.vue'
import GhostPopoverContent from './GhostPopoverContent.vue'
import GhostPopoverTrigger from './GhostPopoverTrigger.vue'
import GhostTooltip from './GhostTooltip.vue'
import GhostTooltipContent from './GhostTooltipContent.vue'
import GhostTooltipTrigger from './GhostTooltipTrigger.vue'
import {
  mergeTooltipDescribedBy,
  type GhostTooltipContentExposed,
  type GhostTooltipTriggerExposed,
} from './ghost-tooltip'

let computePositionOverride:
  | ((
      ...args: Parameters<typeof FloatingDom.computePosition>
    ) => ReturnType<typeof FloatingDom.computePosition>)
  | null = null

vi.mock('@floating-ui/dom', async () => {
  const actual = await vi.importActual<typeof FloatingDom>('@floating-ui/dom')
  return {
    ...actual,
    computePosition: (
      reference: Parameters<typeof actual.computePosition>[0],
      floating: Parameters<typeof actual.computePosition>[1],
      config?: Parameters<typeof actual.computePosition>[2],
    ) => {
      if (computePositionOverride) {
        return computePositionOverride(reference, floating, config)
      }
      return actual.computePosition(reference, floating, config)
    },
  }
})

const attached: ReturnType<typeof mount>[] = []

function mountAttached(component: Parameters<typeof mount>[0]) {
  const wrapper = mount(component, { attachTo: document.body })
  attached.push(wrapper)
  return wrapper
}

function pressKey(key: string, target: EventTarget = document): KeyboardEvent {
  const event = new KeyboardEvent('keydown', {
    key,
    bubbles: true,
    cancelable: true,
  })
  target.dispatchEvent(event)
  return event
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  for (const wrapper of attached) {
    wrapper.unmount()
  }
  attached.length = 0
  computePositionOverride = null
  vi.useRealTimers()
})

describe('GhostTooltip', () => {
  it('merges consumer aria-describedby with tooltip content id when open', () => {
    expect(mergeTooltipDescribedBy('field-help', 'tip-id', false)).toBe(
      'field-help',
    )
    expect(mergeTooltipDescribedBy('field-help', 'tip-id', true)).toBe(
      'field-help tip-id',
    )
    expect(mergeTooltipDescribedBy('field-help tip-id', 'tip-id', true)).toBe(
      'field-help tip-id',
    )
  })

  it('preserves consumer aria-describedby on the trigger when closed and merges while open', async () => {
    const wrapper = mountAttached(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostTooltip,
              { delayDuration: 0, closeDelay: 0 },
              {
                default: () => [
                  h(
                    GhostTooltipTrigger,
                    {
                      id: 'merge-trigger',
                      'aria-describedby': 'field-help',
                    },
                    () => 'Label',
                  ),
                  h(
                    GhostTooltipContent,
                    { id: 'merge-content' },
                    () => 'Extra',
                  ),
                ],
              },
            )
        },
      }),
    )

    const trigger = wrapper.get('#merge-trigger')
    expect(trigger.attributes('aria-describedby')).toBe('field-help')

    await trigger.trigger('pointerenter')
    vi.runOnlyPendingTimers()
    await flushPromises()
    await nextTick()

    expect(trigger.attributes('aria-describedby')).toBe(
      'field-help merge-content',
    )
  })

  it('opens after delay on pointer/focus and wires aria-describedby and role=tooltip', async () => {
    const wrapper = mountAttached(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostTooltip,
              { delayDuration: 300, closeDelay: 0 },
              {
                default: () => [
                  h(GhostTooltipTrigger, { id: 'tt-trigger' }, () => 'Anchor'),
                  h(
                    GhostTooltipContent,
                    { id: 'tt-content' },
                    () => 'Supplemental hint',
                  ),
                ],
              },
            )
        },
      }),
    )

    const trigger = wrapper.get('#tt-trigger')
    await trigger.trigger('pointerenter')
    vi.advanceTimersByTime(299)
    expect(document.querySelector('#tt-content')).toBeNull()

    vi.advanceTimersByTime(1)
    await flushPromises()
    await nextTick()

    const content = document.querySelector<HTMLElement>('#tt-content')
    expect(content).not.toBeNull()
    expect(content?.getAttribute('role')).toBe('tooltip')
    expect(content?.textContent).toBe('Supplemental hint')
    expect(trigger.attributes('aria-describedby')).toBe('tt-content')
    expect(trigger.attributes('data-state')).toBe('open')
  })

  it('honors closeDelay on pointer leave and closes on Escape', async () => {
    const updates: boolean[] = []
    const wrapper = mountAttached(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostTooltip,
              {
                delayDuration: 0,
                closeDelay: 200,
                'onUpdate:open': (open: boolean) => updates.push(open),
              },
              {
                default: () => [
                  h(GhostTooltipTrigger, { id: 'leave-trigger' }, () => 'Term'),
                  h(GhostTooltipContent, { id: 'leave-content' }, () => 'Note'),
                ],
              },
            )
        },
      }),
    )

    const trigger = wrapper.get('#leave-trigger')
    await trigger.trigger('pointerenter')
    vi.runOnlyPendingTimers()
    await flushPromises()
    await nextTick()
    expect(document.querySelector('#leave-content')).not.toBeNull()

    await trigger.trigger('pointerleave')
    vi.advanceTimersByTime(199)
    expect(document.querySelector('#leave-content')).not.toBeNull()

    vi.advanceTimersByTime(1)
    await flushPromises()
    await nextTick()
    expect(document.querySelector('#leave-content')).toBeNull()
    expect(updates).toEqual([true, false])

    await trigger.trigger('pointerenter')
    await flushPromises()
    await nextTick()
    pressKey('Escape')
    await flushPromises()
    await nextTick()
    expect(document.querySelector('#leave-content')).toBeNull()
  })

  it('does not schedule show when the trigger is disabled', async () => {
    const wrapper = mountAttached(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostTooltip,
              { delayDuration: 0 },
              {
                default: () => [
                  h(
                    GhostTooltipTrigger,
                    { disabled: true, id: 'disabled-trigger' },
                    () => 'Off',
                  ),
                  h(GhostTooltipContent, null, () => 'Never'),
                ],
              },
            )
        },
      }),
    )

    const trigger = wrapper.get('#disabled-trigger')
    await trigger.trigger('pointerenter')
    await trigger.trigger('focusin')
    vi.runAllTimers()
    await flushPromises()
    expect(document.querySelector('[role="tooltip"]')).toBeNull()
  })

  describe('on a native link host', () => {
    function mountTrigger(props: Record<string, unknown>) {
      return mountAttached(
        defineComponent({
          setup() {
            return () =>
              h(
                GhostTooltip,
                { delayDuration: 0 },
                {
                  default: () => [
                    h(
                      GhostTooltipTrigger,
                      { id: 'host-trigger', ...props },
                      () => 'Trigger',
                    ),
                    h(GhostTooltipContent, null, () => 'Details'),
                  ],
                },
              )
          },
        }),
      ).get('#host-trigger')
    }

    it('keeps the implicit link role and native Tab stop of an anchor with an href', () => {
      const trigger = mountTrigger({ as: 'a', href: '#profile' })

      expect(trigger.attributes('href')).toBe('#profile')
      expect(trigger.attributes('role')).toBeUndefined()
      expect(trigger.attributes('tabindex')).toBeUndefined()
      expect(trigger.attributes('data-state')).toBe('closed')
    })

    it('keeps the implicit link role when the href is empty', () => {
      const trigger = mountTrigger({ as: 'a', href: '' })

      expect(trigger.attributes('role')).toBeUndefined()
      expect(trigger.attributes('tabindex')).toBeUndefined()
    })

    it.each([
      ['an anchor without an href', { as: 'a' }],
      ['an anchor with a nullish href', { as: 'a', href: undefined }],
      ['another tag', { as: 'span' }],
      ['another tag with a stray href', { as: 'span', href: '#profile' }],
    ])('exposes %s as a focusable button', (_, props) => {
      const trigger = mountTrigger(props)

      expect(trigger.attributes('role')).toBe('button')
      expect(trigger.attributes('tabindex')).toBe('0')
    })

    it('lets a consumer role and tabindex win on a link', () => {
      const trigger = mountTrigger({
        as: 'a',
        href: '#profile',
        role: 'menuitem',
        tabindex: -1,
      })

      expect(trigger.attributes('role')).toBe('menuitem')
      expect(trigger.attributes('tabindex')).toBe('-1')
    })

    it('stops only the tooltip when a link trigger is disabled', async () => {
      const trigger = mountTrigger({
        as: 'a',
        href: '#profile',
        disabled: true,
      })

      // The link still navigates, so it must not be announced as unavailable.
      expect(trigger.attributes('aria-disabled')).toBeUndefined()
      expect(trigger.attributes('disabled')).toBeUndefined()
      expect(trigger.attributes('href')).toBe('#profile')

      await trigger.trigger('pointerenter')
      await trigger.trigger('focusin')
      vi.runAllTimers()
      await flushPromises()
      expect(trigger.attributes('data-state')).toBe('closed')

      const click = new MouseEvent('click', { bubbles: true, cancelable: true })
      trigger.element.dispatchEvent(click)
      expect(click.defaultPrevented).toBe(false)
    })

    it('still marks a disabled non-link host as unavailable', () => {
      const trigger = mountTrigger({ as: 'span', disabled: true })

      expect(trigger.attributes('role')).toBe('button')
      expect(trigger.attributes('aria-disabled')).toBe('true')
      expect(trigger.attributes('tabindex')).toBeUndefined()
    })
  })

  it('supports controlled open and clears timers on unmount', () => {
    const open = ref(true)
    const wrapper = mountAttached(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostTooltip,
              {
                open: open.value,
                delayDuration: 500,
                'onUpdate:open': (value: boolean) => {
                  open.value = value
                },
              },
              {
                default: () => [
                  h(
                    GhostTooltipTrigger,
                    { id: 'controlled-trigger' },
                    () => 'X',
                  ),
                  h(GhostTooltipContent, null, () => 'Controlled'),
                ],
              },
            )
        },
      }),
    )

    expect(document.querySelector('[role="tooltip"]')).not.toBeNull()
    wrapper.unmount()
    vi.runAllTimers()
  })

  it('stays open while the trigger stays focused after pointer leave', async () => {
    const wrapper = mountAttached(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostTooltip,
              { delayDuration: 0, closeDelay: 200 },
              {
                default: () => [
                  h(
                    GhostTooltipTrigger,
                    { id: 'focus-stay-trigger' },
                    () => 'Focus',
                  ),
                  h(
                    GhostTooltipContent,
                    { id: 'focus-stay-content' },
                    () => 'Hint',
                  ),
                ],
              },
            )
        },
      }),
    )

    const trigger = wrapper.get('#focus-stay-trigger')
    await trigger.trigger('focusin')
    vi.runOnlyPendingTimers()
    await flushPromises()
    await nextTick()
    expect(document.querySelector('#focus-stay-content')).not.toBeNull()

    await trigger.trigger('pointerleave')
    vi.advanceTimersByTime(400)
    await flushPromises()
    await nextTick()
    expect(document.querySelector('#focus-stay-content')).not.toBeNull()
  })

  it('cancels close when pointer enters hoverable content during closeDelay', async () => {
    mountAttached(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostTooltip,
              { delayDuration: 0, closeDelay: 200 },
              {
                default: () => [
                  h(
                    GhostTooltipTrigger,
                    { id: 'hoverable-trigger' },
                    () => 'Move',
                  ),
                  h(
                    GhostTooltipContent,
                    { id: 'hoverable-content' },
                    () => 'Hoverable',
                  ),
                ],
              },
            )
        },
      }),
    )

    const trigger = document.querySelector<HTMLElement>('#hoverable-trigger')
    trigger?.dispatchEvent(new PointerEvent('pointerenter', { bubbles: true }))
    vi.runOnlyPendingTimers()
    await flushPromises()
    await nextTick()

    trigger?.dispatchEvent(new PointerEvent('pointerleave', { bubbles: true }))
    vi.advanceTimersByTime(50)

    const content = document.querySelector<HTMLElement>('#hoverable-content')
    content?.dispatchEvent(new PointerEvent('pointerenter', { bubbles: true }))
    vi.advanceTimersByTime(500)
    await flushPromises()
    await nextTick()

    expect(document.querySelector('#hoverable-content')).not.toBeNull()
    expect(content?.getAttribute('data-hoverable')).toBe('')
  })

  it('hides immediately when disableHoverableContent is true', async () => {
    const wrapper = mountAttached(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostTooltip,
              {
                delayDuration: 0,
                disableHoverableContent: true,
              },
              {
                default: () => [
                  h(GhostTooltipTrigger, { id: 'instant-trigger' }, () => 'Go'),
                  h(
                    GhostTooltipContent,
                    { id: 'instant-content' },
                    () => 'Tip',
                  ),
                ],
              },
            )
        },
      }),
    )

    const trigger = wrapper.get('#instant-trigger')
    await trigger.trigger('pointerenter')
    vi.runOnlyPendingTimers()
    await flushPromises()
    await nextTick()
    expect(document.querySelector('#instant-content')).not.toBeNull()

    await trigger.trigger('pointerleave')
    vi.runOnlyPendingTimers()
    await flushPromises()
    await nextTick()
    expect(document.querySelector('#instant-content')).toBeNull()
  })

  it('renders inline without portal and opens on focusin', async () => {
    mountAttached(
      defineComponent({
        setup() {
          return () =>
            h(
              'div',
              { id: 'host' },
              h(
                GhostTooltip,
                { delayDuration: 0 },
                {
                  default: () => [
                    h(GhostTooltipTrigger, { id: 'focus-trigger' }, () => 'F'),
                    h(
                      GhostTooltipContent,
                      { id: 'focus-content', portal: false },
                      () => 'Focus tip',
                    ),
                  ],
                },
              ),
            )
        },
      }),
    )

    const trigger = document.querySelector<HTMLElement>('#focus-trigger')
    expect(trigger).not.toBeNull()
    trigger?.dispatchEvent(new FocusEvent('focusin', { bubbles: true }))
    vi.runOnlyPendingTimers()
    await flushPromises()
    await nextTick()

    const content = document.querySelector('#focus-content')
    expect(content).not.toBeNull()
    expect(document.querySelector('#host')?.contains(content ?? null)).toBe(
      true,
    )
  })

  it('exposes focus and blur helpers on trigger and content refs', async () => {
    const triggerRef = ref<GhostTooltipTriggerExposed | null>(null)
    const contentRef = ref<GhostTooltipContentExposed | null>(null)
    mountAttached(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostTooltip,
              { delayDuration: 0 },
              {
                default: () => [
                  h(
                    GhostTooltipTrigger,
                    { ref: triggerRef, id: 'expose-trigger' },
                    () => 'Expose',
                  ),
                  h(
                    GhostTooltipContent,
                    { ref: contentRef, id: 'expose-content' },
                    () => 'Expose body',
                  ),
                ],
              },
            )
        },
      }),
    )

    document
      .querySelector<HTMLElement>('#expose-trigger')
      ?.dispatchEvent(new PointerEvent('pointerenter', { bubbles: true }))
    vi.runOnlyPendingTimers()
    await flushPromises()
    await nextTick()

    triggerRef.value?.focus()
    triggerRef.value?.blur()
    contentRef.value?.focus()
    contentRef.value?.blur()
    expect(contentRef.value?.element?.id).toBe('expose-content')
  })

  it('resolves GhostButton as trigger element for floating anchor', async () => {
    const triggerRef = ref<GhostTooltipTriggerExposed | null>(null)
    mountAttached(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostTooltip,
              { delayDuration: 0 },
              {
                default: () => [
                  h(
                    GhostTooltipTrigger,
                    { ref: triggerRef, as: GhostButton },
                    () => 'Wrapped',
                  ),
                  h(GhostTooltipContent, null, () => 'Wrapped hint'),
                ],
              },
            )
        },
      }),
    )

    await nextTick()
    const el = triggerRef.value?.element
    expect(el?.tagName).toBe('BUTTON')
  })

  it('cancels pending open when pointer leaves before delay', async () => {
    const updates: boolean[] = []
    const wrapper = mountAttached(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostTooltip,
              {
                delayDuration: 300,
                closeDelay: 0,
                'onUpdate:open': (open: boolean) => updates.push(open),
              },
              {
                default: () => [
                  h(
                    GhostTooltipTrigger,
                    { id: 'cancel-pointer-trigger' },
                    () => 'Anchor',
                  ),
                  h(
                    GhostTooltipContent,
                    { id: 'cancel-pointer-content' },
                    () => 'Hint',
                  ),
                ],
              },
            )
        },
      }),
    )

    const trigger = wrapper.get('#cancel-pointer-trigger')
    await trigger.trigger('pointerenter')
    vi.advanceTimersByTime(150)
    await trigger.trigger('pointerleave')

    vi.advanceTimersByTime(300)
    await flushPromises()
    await nextTick()

    expect(document.querySelector('#cancel-pointer-content')).toBeNull()
    expect(updates).toEqual([])
  })

  it('cancels pending open when focus leaves before delay', async () => {
    const updates: boolean[] = []
    const wrapper = mountAttached(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostTooltip,
              {
                delayDuration: 300,
                closeDelay: 0,
                'onUpdate:open': (open: boolean) => updates.push(open),
              },
              {
                default: () => [
                  h(
                    GhostTooltipTrigger,
                    { id: 'cancel-focus-trigger' },
                    () => 'Anchor',
                  ),
                  h(
                    GhostTooltipContent,
                    { id: 'cancel-focus-content' },
                    () => 'Hint',
                  ),
                ],
              },
            )
        },
      }),
    )

    const trigger = wrapper.get('#cancel-focus-trigger')
    await trigger.trigger('focusin')
    vi.advanceTimersByTime(150)
    await trigger.trigger('focusout')

    vi.advanceTimersByTime(300)
    await flushPromises()
    await nextTick()

    expect(document.querySelector('#cancel-focus-content')).toBeNull()
    expect(updates).toEqual([])
  })

  it('keeps pending open while another activation source remains active, then cancels once all leave', async () => {
    const updates: boolean[] = []
    const wrapper = mountAttached(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostTooltip,
              {
                delayDuration: 300,
                closeDelay: 0,
                'onUpdate:open': (open: boolean) => updates.push(open),
              },
              {
                default: () => [
                  h(
                    GhostTooltipTrigger,
                    { id: 'multi-source-trigger' },
                    () => 'Anchor',
                  ),
                  h(
                    GhostTooltipContent,
                    { id: 'multi-source-content' },
                    () => 'Hint',
                  ),
                ],
              },
            )
        },
      }),
    )

    const trigger = wrapper.get('#multi-source-trigger')
    await trigger.trigger('pointerenter')
    await trigger.trigger('focusin')
    vi.advanceTimersByTime(150)
    await trigger.trigger('pointerleave')

    vi.advanceTimersByTime(150)
    await flushPromises()
    await nextTick()

    expect(document.querySelector('#multi-source-content')).not.toBeNull()
    expect(updates).toEqual([true])

    await trigger.trigger('focusout')
    vi.runOnlyPendingTimers()
    await flushPromises()
    await nextTick()
    expect(document.querySelector('#multi-source-content')).toBeNull()

    await trigger.trigger('pointerenter')
    await trigger.trigger('focusin')
    vi.advanceTimersByTime(100)
    await trigger.trigger('pointerleave')
    await trigger.trigger('focusout')

    vi.advanceTimersByTime(300)
    await flushPromises()
    await nextTick()
    expect(document.querySelector('#multi-source-content')).toBeNull()
    expect(updates).toEqual([true, false])
  })

  it('merges consumer classes (string, array, object, CSS Module) with ghost-tooltip-content', async () => {
    const active = ref(true)
    const moduleStyles = { surface: 'TooltipModule_surface__xyz789' }
    const wrapper = mountAttached(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostTooltip,
              { defaultOpen: true },
              {
                default: () => [
                  h(GhostTooltipTrigger, null, () => 'Anchor'),
                  h(
                    GhostTooltipContent,
                    {
                      id: 'tooltip-class-merge',
                      portal: false,
                      class: [
                        'consumer-surface',
                        { 'is-active': active.value, 'is-hidden': false },
                        [moduleStyles.surface],
                      ],
                    },
                    () => 'Hint',
                  ),
                ],
              },
            )
        },
      }),
    )

    await flushPromises()
    await nextTick()

    const content = wrapper.get('#tooltip-class-merge')
    expect(content.classes()).toContain('ghost-tooltip-content')
    expect(content.classes()).toContain('consumer-surface')
    expect(content.classes()).toContain('is-active')
    expect(content.classes()).not.toContain('is-hidden')
    expect(content.classes()).toContain('TooltipModule_surface__xyz789')

    active.value = false
    await nextTick()
    expect(content.classes()).toContain('ghost-tooltip-content')
    expect(content.classes()).not.toContain('is-active')
  })

  describe('Escape coordination with overlay layers', () => {
    async function settle(): Promise<void> {
      await flushPromises()
      await nextTick()
    }

    it.each([
      { portal: true, label: 'portaled' },
      { portal: false, label: 'inline' },
    ])(
      'closes only a $label tooltip inside a dialog on the first Escape',
      async ({ portal }) => {
        const dialogOpen = ref(true)
        const tooltipOpen = ref(false)
        const dialogUpdates: boolean[] = []
        const tooltipUpdates: boolean[] = []

        mountAttached(
          defineComponent({
            setup() {
              return () =>
                h(
                  GhostDialog,
                  {
                    open: dialogOpen.value,
                    'onUpdate:open': (open: boolean) => {
                      dialogUpdates.push(open)
                      dialogOpen.value = open
                    },
                  },
                  {
                    default: () => [
                      h(
                        GhostDialogContent,
                        { 'aria-label': 'Settings', id: 'esc-dialog' },
                        () => [
                          h(
                            GhostTooltip,
                            {
                              open: tooltipOpen.value,
                              'onUpdate:open': (open: boolean) => {
                                tooltipUpdates.push(open)
                                tooltipOpen.value = open
                              },
                            },
                            {
                              default: () => [
                                h(
                                  GhostTooltipTrigger,
                                  { id: 'esc-trigger' },
                                  () => 'Info',
                                ),
                                h(
                                  GhostTooltipContent,
                                  { id: 'esc-tip', portal },
                                  () => 'Diagnostic',
                                ),
                              ],
                            },
                          ),
                        ],
                      ),
                    ],
                  },
                )
            },
          }),
        )
        await settle()

        // Open after the dialog, as a hover/focus delay would.
        tooltipOpen.value = true
        await settle()
        const tip = document.querySelector('#esc-tip')
        expect(tip).not.toBeNull()
        expect(
          document.querySelector('#esc-dialog')?.contains(tip ?? null),
        ).toBe(!portal)

        pressKey('Escape')
        await settle()
        expect(tooltipUpdates).toEqual([false])
        expect(dialogUpdates).toEqual([])
        expect(document.querySelector('#esc-tip')).toBeNull()
        expect(document.querySelector('#esc-dialog')).not.toBeNull()

        pressKey('Escape')
        await settle()
        expect(dialogUpdates).toEqual([false])
        expect(tooltipUpdates).toEqual([false])
      },
    )

    it('leaves a consumer-canceled Escape to the consumer', async () => {
      const updates: boolean[] = []
      mountAttached(
        defineComponent({
          setup() {
            return () =>
              h(
                GhostTooltip,
                {
                  defaultOpen: true,
                  'onUpdate:open': (open: boolean) => updates.push(open),
                },
                {
                  default: () => [
                    h(GhostTooltipTrigger, { id: 'cancel-trigger' }, () => 'T'),
                    h(GhostTooltipContent, { id: 'cancel-tip' }, () => 'Tip'),
                  ],
                },
              )
          },
        }),
      )
      await settle()
      const trigger = document.querySelector('#cancel-trigger')
      if (!trigger) {
        throw new Error('expected trigger')
      }
      trigger.addEventListener('keydown', (event) => {
        event.preventDefault()
      })

      pressKey('Escape', trigger)
      await settle()
      expect(updates).toEqual([])
      expect(document.querySelector('#cancel-tip')).not.toBeNull()
    })

    it('closes a tooltip above an open popover first and keeps outside presses dismissing the popover', async () => {
      const popoverOpen = ref(true)
      const tooltipOpen = ref(false)
      const popoverUpdates: boolean[] = []

      mountAttached(
        defineComponent({
          setup() {
            return () =>
              h('div', [
                h('button', { type: 'button', id: 'outside' }, 'Outside'),
                h(
                  GhostPopover,
                  {
                    open: popoverOpen.value,
                    'onUpdate:open': (open: boolean) => {
                      popoverUpdates.push(open)
                      popoverOpen.value = open
                    },
                  },
                  {
                    default: () => [
                      h(GhostPopoverTrigger, () => 'Filters'),
                      h(GhostPopoverContent, { id: 'pop' }, () => [
                        h(
                          GhostTooltip,
                          {
                            open: tooltipOpen.value,
                            'onUpdate:open': (open: boolean) => {
                              tooltipOpen.value = open
                            },
                          },
                          {
                            default: () => [
                              h(GhostTooltipTrigger, () => 'Hint'),
                              h(
                                GhostTooltipContent,
                                { id: 'pop-tip' },
                                () => 'Tip',
                              ),
                            ],
                          },
                        ),
                      ]),
                    ],
                  },
                ),
              ])
          },
        }),
      )
      await settle()
      tooltipOpen.value = true
      await settle()

      pressKey('Escape')
      await settle()
      expect(tooltipOpen.value).toBe(false)
      expect(popoverUpdates).toEqual([])

      // A tooltip on top must not block outside-pointer dismissal beneath it.
      tooltipOpen.value = true
      await settle()
      const outside = document.querySelector('#outside')
      if (!outside) {
        throw new Error('expected outside button')
      }
      outside.dispatchEvent(
        new PointerEvent('pointerdown', { bubbles: true, cancelable: true }),
      )
      await settle()
      expect(popoverUpdates).toEqual([false])
    })

    it('removes its document listener once closed and on unmount', async () => {
      const remove = vi.spyOn(document, 'removeEventListener')
      const open = ref(true)
      const wrapper = mountAttached(
        defineComponent({
          setup() {
            return () =>
              h(
                GhostTooltip,
                { open: open.value },
                {
                  default: () => [
                    h(GhostTooltipTrigger, () => 'T'),
                    h(GhostTooltipContent, () => 'Tip'),
                  ],
                },
              )
          },
        }),
      )
      await settle()
      open.value = false
      await settle()
      expect(remove).toHaveBeenCalledWith(
        'keydown',
        expect.any(Function),
        false,
      )
      wrapper.unmount()
      remove.mockRestore()
    })
  })
})
