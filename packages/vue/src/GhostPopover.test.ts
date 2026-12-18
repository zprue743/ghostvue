import type * as FloatingDom from '@floating-ui/dom'
import { flushPromises, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'

import GhostButton from './GhostButton.vue'
import GhostPopover from './GhostPopover.vue'
import GhostPopoverClose from './GhostPopoverClose.vue'
import GhostPopoverContent from './GhostPopoverContent.vue'
import GhostPopoverTrigger from './GhostPopoverTrigger.vue'
import type {
  GhostPopoverContentExposed,
  GhostPopoverTriggerExposed,
} from './ghost-popover'
import { useDismissableLayer } from './use-dismissable-layer'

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

function pointerDown(target: EventTarget): PointerEvent {
  const event = new PointerEvent('pointerdown', {
    bubbles: true,
    cancelable: true,
  })
  target.dispatchEvent(event)
  return event
}

afterEach(() => {
  for (const wrapper of attached) {
    wrapper.unmount()
  }
  attached.length = 0
  computePositionOverride = null
})

describe('GhostPopover', () => {
  it('supports uncontrolled open/defaultOpen, controlled open, and v-if unmounting', async () => {
    const uncontrolledUpdates: boolean[] = []
    const uncontrolled = mountAttached(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostPopover,
              {
                defaultOpen: false,
                'onUpdate:open': (value: boolean) =>
                  uncontrolledUpdates.push(value),
              },
              {
                default: () => [
                  h(GhostPopoverTrigger, null, () => 'Toggle'),
                  h(GhostPopoverContent, null, () => [
                    h('button', { type: 'button' }, 'Inside action'),
                  ]),
                ],
              },
            )
        },
      }),
    )

    const trigger = uncontrolled.get('[data-part="trigger"]')
    expect(trigger.attributes('data-state')).toBe('closed')
    expect(trigger.attributes('aria-expanded')).toBe('false')
    expect(document.querySelector('[data-part="content"]')).toBeNull()

    ;(trigger.element as HTMLElement).focus()
    await trigger.trigger('click')
    await flushPromises()

    expect(uncontrolledUpdates).toEqual([true])
    expect(trigger.attributes('data-state')).toBe('open')
    expect(trigger.attributes('aria-expanded')).toBe('true')
    expect(document.querySelector('[data-part="content"]')).not.toBeNull()

    await trigger.trigger('click')
    await flushPromises()
    expect(uncontrolledUpdates).toEqual([true, false])
    expect(document.querySelector('[data-part="content"]')).toBeNull()

    // Controlled mode does not change unless parent updates open prop.
    const open = ref(false)
    const controlledUpdates: boolean[] = []
    const controlled = mountAttached(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostPopover,
              {
                open: open.value,
                'onUpdate:open': (value: boolean) =>
                  controlledUpdates.push(value),
              },
              {
                default: () => [
                  h(GhostPopoverTrigger, null, () => 'Controlled'),
                  h(GhostPopoverContent, null, () => 'Controlled body'),
                ],
              },
            )
        },
      }),
    )

    const controlledTrigger = controlled.get('[data-part="trigger"]')
    await controlledTrigger.trigger('click')
    await flushPromises()
    expect(controlledUpdates).toEqual([true])
    expect(document.querySelector('[data-part="content"]')).toBeNull()

    open.value = true
    await nextTick()
    await flushPromises()
    expect(controlledTrigger.attributes('aria-expanded')).toBe('true')
    expect(document.querySelector('[data-part="content"]')).not.toBeNull()
  })

  it('wires APG non-modal dialog ARIA attributes and supports custom label overrides', async () => {
    const wrapper = mountAttached(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostPopover,
              { defaultOpen: true },
              {
                default: () => [
                  h(GhostPopoverTrigger, null, () => 'Details'),
                  h(GhostPopoverContent, null, () => 'Body text'),
                ],
              },
            )
        },
      }),
    )

    await flushPromises()
    const trigger = wrapper.get('[data-part="trigger"]')
    const content = document.querySelector<HTMLElement>('[data-part="content"]')
    expect(content).not.toBeNull()
    if (!content) {
      throw new Error('Expected content element')
    }

    expect(trigger.attributes('type')).toBe('button')
    expect(trigger.attributes('aria-haspopup')).toBe('dialog')
    expect(trigger.attributes('aria-expanded')).toBe('true')
    expect(trigger.attributes('aria-controls')).toBe(content.id)
    expect(content.getAttribute('role')).toBe('dialog')
    expect(content.hasAttribute('aria-modal')).toBe(false)
    expect(content.getAttribute('aria-labelledby')).toBe(
      trigger.attributes('id'),
    )
    expect(content.getAttribute('data-state')).toBe('open')
    expect(content.getAttribute('data-placement')).toBe('bottom')

    // Explicit aria-label suppresses automatic aria-labelledby.
    mountAttached(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostPopover,
              { defaultOpen: true },
              {
                default: () => [
                  h(GhostPopoverTrigger, null, () => 'Info'),
                  h(
                    GhostPopoverContent,
                    { 'aria-label': 'Custom info panel' },
                    () => 'Body',
                  ),
                ],
              },
            )
        },
      }),
    )
    await flushPromises()
    const customContent = document.querySelectorAll<HTMLElement>(
      '[data-part="content"]',
    )[1]
    expect(customContent?.getAttribute('aria-label')).toBe('Custom info panel')
    expect(customContent?.hasAttribute('aria-labelledby')).toBe(false)
  })

  it('does not inherit menu, tooltip, or modal dialog semantics (GHO-78)', async () => {
    mountAttached(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostPopover,
              { defaultOpen: true },
              {
                default: () => [
                  h(GhostPopoverTrigger, null, () => 'Open'),
                  h(GhostPopoverContent, null, () => 'Panel'),
                ],
              },
            )
        },
      }),
    )
    await flushPromises()

    const trigger = document.querySelector('[data-part="trigger"]')
    const content = document.querySelector('[data-part="content"]')
    expect(trigger?.getAttribute('aria-haspopup')).toBe('dialog')
    expect(content?.getAttribute('role')).toBe('dialog')
    expect(content?.hasAttribute('aria-modal')).toBe(false)
  })

  it('does not open when GhostPopoverTrigger uses native disabled', async () => {
    const wrapper = mountAttached(
      defineComponent({
        setup() {
          return () =>
            h(GhostPopover, null, {
              default: () => [
                h(GhostPopoverTrigger, { disabled: true }, () => 'Disabled'),
                h(GhostPopoverContent, null, () => 'Should stay closed'),
              ],
            })
        },
      }),
    )

    const trigger = wrapper.get('[data-part="trigger"]')
    expect(trigger.attributes('disabled')).toBeDefined()

    await trigger.trigger('click')
    await flushPromises()
    expect(document.querySelector('[data-part="content"]')).toBeNull()

    pressKey('Enter', trigger.element)
    await flushPromises()
    expect(document.querySelector('[data-part="content"]')).toBeNull()
  })

  it('keeps content visibility:hidden until useFloating resolves isPositioned', async () => {
    type ComputeResult = Awaited<ReturnType<typeof FloatingDom.computePosition>>
    let resolvePosition: ((result: ComputeResult) => void) | undefined
    computePositionOverride = () =>
      new Promise<ComputeResult>((resolve) => {
        resolvePosition = resolve
      })

    const wrapper = mountAttached(
      defineComponent({
        setup() {
          return () =>
            h(GhostPopover, null, {
              default: () => [
                h(GhostPopoverTrigger, null, () => 'Open'),
                h(GhostPopoverContent, null, () => [
                  h('button', { type: 'button' }, 'Focusable'),
                ]),
              ],
            })
        },
      }),
    )

    const trigger = wrapper.get('[data-part="trigger"]')
    ;(trigger.element as HTMLElement).focus()
    await trigger.trigger('click')
    await nextTick()

    const content = document.querySelector<HTMLElement>('[data-part="content"]')
    expect(content).not.toBeNull()
    expect(content?.style.visibility).toBe('hidden')

    resolvePosition?.({
      x: 24,
      y: 48,
      placement: 'bottom',
      strategy: 'absolute',
      middlewareData: {},
    })
    await flushPromises()

    expect(content?.style.visibility).not.toBe('hidden')
    expect(content?.style.left).toBe('24px')
    expect(content?.style.top).toBe('48px')
    expect(document.activeElement?.textContent).toBe('Focusable')
  })

  it('does not stay visibility:hidden and still moves focus in when no trigger anchor is registered', async () => {
    // Even if computePosition never resolves, standalone content has no anchor
    // to wait on and must become visible and autofocus on a closed-to-open transition.
    computePositionOverride = () => new Promise(() => undefined)
    const open = ref(false)

    mountAttached(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostPopover,
              { open: open.value },
              {
                default: () =>
                  h(GhostPopoverContent, { 'aria-label': 'Standalone' }, () => [
                    h('button', { type: 'button' }, 'Standalone action'),
                  ]),
              },
            )
        },
      }),
    )

    open.value = true
    await flushPromises()
    const content = document.querySelector<HTMLElement>('[data-part="content"]')
    expect(content).not.toBeNull()
    expect(content?.style.visibility).not.toBe('hidden')
    expect(document.activeElement?.textContent).toBe('Standalone action')
  })

  it('does not steal focus on mount when defaultOpen or open=true, and focuses content when opened later via trigger', async () => {
    // 1. Focus stays on document.body when defaultOpen=true mounts with no focused element.
    ;(document.activeElement as HTMLElement | null)?.blur()
    expect(document.activeElement).toBe(document.body)

    const bodyMount = mountAttached(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostPopover,
              { defaultOpen: true },
              {
                default: () => [
                  h(GhostPopoverTrigger, null, () => 'Body default trigger'),
                  h(GhostPopoverContent, null, () => [
                    h(
                      'button',
                      { type: 'button', 'data-testid': 'body-default-action' },
                      'Inside action',
                    ),
                  ]),
                ],
              },
            )
        },
      }),
    )

    await flushPromises()
    expect(
      document.querySelector('[data-testid="body-default-action"]'),
    ).not.toBeNull()
    expect(document.activeElement).toBe(document.body)
    bodyMount.unmount()

    // 2. Focus stays on a pre-focused input on mount (both defaultOpen and controlled open=true),
    // and closing then reopening via the trigger moves focus into the content.
    const preFocusedWrapper = mountAttached(
      defineComponent({
        setup() {
          return () =>
            h('div', [
              h('input', {
                'data-testid': 'pre-focused-input',
                type: 'text',
              }),
              h(
                GhostPopover,
                { defaultOpen: true },
                {
                  default: () => [
                    h(
                      GhostPopoverTrigger,
                      { 'data-testid': 'default-open-trigger' },
                      () => 'Toggle defaultOpen',
                    ),
                    h(GhostPopoverContent, null, () => [
                      h(
                        'button',
                        {
                          type: 'button',
                          'data-testid': 'default-open-inside',
                        },
                        'Inside button',
                      ),
                    ]),
                  ],
                },
              ),
            ])
        },
      }),
    )

    const preFocusedInput = preFocusedWrapper.get(
      '[data-testid="pre-focused-input"]',
    ).element as HTMLElement
    preFocusedInput.focus()
    expect(document.activeElement).toBe(preFocusedInput)

    await flushPromises()
    expect(
      document.querySelector('[data-testid="default-open-inside"]'),
    ).not.toBeNull()
    expect(document.activeElement).toBe(preFocusedInput)

    const trigger = preFocusedWrapper.get(
      '[data-testid="default-open-trigger"]',
    )
    ;(trigger.element as HTMLElement).focus()
    // Close first, then reopen via trigger -> now autofocuses content.
    await trigger.trigger('click')
    await flushPromises()
    expect(
      document.querySelector('[data-testid="default-open-inside"]'),
    ).toBeNull()

    await trigger.trigger('click')
    await flushPromises()
    const insideButton = document.querySelector<HTMLElement>(
      '[data-testid="default-open-inside"]',
    )
    expect(insideButton).not.toBeNull()
    expect(document.activeElement).toBe(insideButton)
    preFocusedWrapper.unmount()

    // 3. Lazily mounted GhostPopoverContent (v-if="open" on the root slot) still autofocuses when opened via the trigger.
    const lazyWrapper = mountAttached(
      defineComponent({
        setup() {
          return () =>
            h(GhostPopover, null, {
              default: ({ open }: { open: boolean }) => [
                h(
                  GhostPopoverTrigger,
                  { 'data-testid': 'lazy-trigger' },
                  () => 'Open lazy',
                ),
                open
                  ? h(GhostPopoverContent, null, () => [
                      h(
                        'button',
                        { type: 'button', 'data-testid': 'lazy-inside' },
                        'Lazy action',
                      ),
                    ])
                  : null,
              ],
            })
        },
      }),
    )

    const lazyTrigger = lazyWrapper.get('[data-testid="lazy-trigger"]')
    ;(lazyTrigger.element as HTMLElement).focus()
    await lazyTrigger.trigger('click')
    await flushPromises()
    const lazyInside = document.querySelector<HTMLElement>(
      '[data-testid="lazy-inside"]',
    )
    expect(lazyInside).not.toBeNull()
    expect(document.activeElement).toBe(lazyInside)
  })

  it('keeps focus off trigger when clicking a child span/svg/text of an outside button and restores focus when clicking plain outside text', async () => {
    const wrapper = mountAttached(
      defineComponent({
        setup() {
          return () =>
            h('div', [
              h('button', { type: 'button', 'data-testid': 'outside-btn' }, [
                h('span', { 'data-testid': 'outside-btn-span' }, 'Span child'),
                h('svg', { 'data-testid': 'outside-btn-svg' }, [
                  h('path', { 'data-testid': 'outside-btn-path' }),
                ]),
              ]),
              h('p', { 'data-testid': 'outside-plain-text' }, 'Plain text'),
              h(GhostPopover, null, {
                default: () => [
                  h(GhostPopoverTrigger, null, () => 'Trigger'),
                  h(GhostPopoverContent, null, () => [
                    h('button', { type: 'button' }, 'Popover action'),
                  ]),
                ],
              }),
            ])
        },
      }),
    )

    const trigger = wrapper.get('[data-part="trigger"]')
    const outsideBtn = wrapper.get('[data-testid="outside-btn"]')
      .element as HTMLElement
    const outsideBtnSpan = wrapper.get(
      '[data-testid="outside-btn-span"]',
    ).element
    const outsideBtnPath = wrapper.get(
      '[data-testid="outside-btn-path"]',
    ).element
    const outsidePlainText = wrapper.get(
      '[data-testid="outside-plain-text"]',
    ).element

    // 1. Clicking child <span> inside an outside button keeps focus off the trigger.
    ;(trigger.element as HTMLElement).focus()
    await trigger.trigger('click')
    await flushPromises()
    expect(document.querySelector('[data-part="content"]')).not.toBeNull()

    pointerDown(outsideBtnSpan)
    outsideBtn.focus()
    await flushPromises()
    expect(document.querySelector('[data-part="content"]')).toBeNull()
    expect(document.activeElement).toBe(outsideBtn)

    // 2. Clicking an SVGElement child inside an outside button also keeps focus off the trigger.
    ;(trigger.element as HTMLElement).focus()
    await trigger.trigger('click')
    await flushPromises()
    pointerDown(outsideBtnPath)
    outsideBtn.focus()
    await flushPromises()
    expect(document.querySelector('[data-part="content"]')).toBeNull()
    expect(document.activeElement).toBe(outsideBtn)

    // 3. Clicking a Text node inside an outside button keeps focus off the trigger.
    ;(trigger.element as HTMLElement).focus()
    await trigger.trigger('click')
    await flushPromises()
    const textNode = outsideBtnSpan.firstChild
    expect(textNode).not.toBeNull()
    if (textNode) {
      pointerDown(textNode)
    }
    outsideBtn.focus()
    await flushPromises()
    expect(document.querySelector('[data-part="content"]')).toBeNull()
    expect(document.activeElement).toBe(outsideBtn)

    // 4. Clicking plain outside text restores focus to the trigger.
    ;(trigger.element as HTMLElement).focus()
    await trigger.trigger('click')
    await flushPromises()
    pointerDown(outsidePlainText)
    await flushPromises()
    expect(document.querySelector('[data-part="content"]')).toBeNull()
    expect(document.activeElement).toBe(trigger.element)
  })

  it('resets shouldRestoreFocus when a controlled parent ignores update:open after an outside focusable click', async () => {
    const open = ref(false)
    const wrapper = mountAttached(
      defineComponent({
        setup() {
          return () =>
            h('div', [
              h('input', {
                'data-testid': 'outside-input',
                type: 'text',
              }),
              h(
                GhostPopover,
                {
                  open: open.value,
                  // Parent intentionally ignores update:open on outside click.
                },
                {
                  default: () => [
                    h(GhostPopoverTrigger, null, () => 'Controlled trigger'),
                    h(GhostPopoverContent, null, () => [
                      h('button', { type: 'button' }, 'Inside control'),
                    ]),
                  ],
                },
              ),
            ])
        },
      }),
    )

    const trigger = wrapper.get('[data-part="trigger"]')
    const outsideInput = wrapper.get('[data-testid="outside-input"]')
      .element as HTMLElement

    // Open popover from trigger so trigger is recorded as previouslyFocused.
    ;(trigger.element as HTMLElement).focus()
    open.value = true
    await flushPromises()
    expect(document.querySelector('[data-part="content"]')).not.toBeNull()

    // Click outside focusable input; parent ignores update:open and keeps open=true.
    pointerDown(outsideInput)
    outsideInput.focus()
    await flushPromises()
    expect(document.querySelector('[data-part="content"]')).not.toBeNull()
    expect(document.activeElement).toBe(outsideInput)

    // Later, parent closes the popover programmatically -> focus returns to trigger.
    open.value = false
    await flushPromises()
    expect(document.querySelector('[data-part="content"]')).toBeNull()
    expect(document.activeElement).toBe(trigger.element)
  })

  it('moves focus in on open (first focusable, else content) and restores to trigger on close', async () => {
    // 1. With focusable child + Escape
    const withFocusable = mountAttached(
      defineComponent({
        setup() {
          return () =>
            h(GhostPopover, null, {
              default: () => [
                h(GhostPopoverTrigger, null, () => 'Open A'),
                h(GhostPopoverContent, null, () => [
                  h('input', { 'data-testid': 'inside-input', type: 'text' }),
                  h(GhostPopoverClose, null, () => 'Close A'),
                ]),
              ],
            })
        },
      }),
    )

    const triggerA = withFocusable.get('[data-part="trigger"]')
    ;(triggerA.element as HTMLElement).focus()
    await triggerA.trigger('click')
    await flushPromises()

    const input = document.querySelector<HTMLElement>(
      '[data-testid="inside-input"]',
    )
    expect(document.activeElement).toBe(input)

    pressKey('Escape')
    await flushPromises()
    expect(document.querySelector('[data-part="content"]')).toBeNull()
    expect(document.activeElement).toBe(triggerA.element)

    // Reopen and close via GhostPopoverClose -> restores focus to trigger.
    await triggerA.trigger('click')
    await flushPromises()
    const closeBtn = document.querySelector<HTMLElement>('[data-part="close"]')
    expect(closeBtn).not.toBeNull()
    closeBtn?.click()
    await flushPromises()
    expect(document.querySelector('[data-part="content"]')).toBeNull()
    expect(document.activeElement).toBe(triggerA.element)

    // 2. Without focusable children -> focuses content container itself.
    const noFocusable = mountAttached(
      defineComponent({
        setup() {
          return () =>
            h(GhostPopover, null, {
              default: () => [
                h(GhostPopoverTrigger, null, () => 'Open B'),
                h(GhostPopoverContent, null, () => h('p', 'Read-only text')),
              ],
            })
        },
      }),
    )

    const triggerB = noFocusable.findAll('[data-part="trigger"]').at(-1)
    if (!triggerB) {
      throw new Error('Expected trigger B')
    }
    ;(triggerB.element as HTMLElement).focus()
    await triggerB.trigger('click')
    await flushPromises()

    const contentB = document.querySelector<HTMLElement>(
      '[data-part="content"]',
    )
    expect(document.activeElement).toBe(contentB)
    pressKey('Escape')
    await flushPromises()
    expect(document.activeElement).toBe(triggerB.element)
  })

  it('dismisses on outside pointerdown, toggles cleanly on trigger click, and removes layer on v-if unmount', async () => {
    const outerDismiss = vi.fn()
    const outerEl = ref<HTMLElement | null>(null)

    const wrapper = mountAttached(
      defineComponent({
        setup() {
          useDismissableLayer(outerEl, { onDismiss: outerDismiss })
          return () =>
            h('div', [
              h('div', { ref: outerEl, 'data-testid': 'lower-layer' }, 'Base'),
              h('div', { 'data-testid': 'outside-node' }, 'Outside'),
              h(GhostPopover, null, {
                default: () => [
                  h(GhostPopoverTrigger, null, () => 'Anchor'),
                  h(GhostPopoverContent, null, () => [
                    h('button', { type: 'button' }, 'Action'),
                  ]),
                ],
              }),
            ])
        },
      }),
    )

    const trigger = wrapper.get('[data-part="trigger"]')
    const outsideNode = wrapper.get('[data-testid="outside-node"]').element

    // Pointerdown on trigger does NOT close-then-reopen; click toggles cleanly.
    ;(trigger.element as HTMLElement).focus()
    await trigger.trigger('click')
    await flushPromises()
    expect(document.querySelector('[data-part="content"]')).not.toBeNull()

    pointerDown(trigger.element)
    await flushPromises()
    expect(document.querySelector('[data-part="content"]')).not.toBeNull()

    await trigger.trigger('click')
    await flushPromises()
    expect(document.querySelector('[data-part="content"]')).toBeNull()

    // Open again, then dismiss via outside pointerdown.
    await trigger.trigger('click')
    await flushPromises()
    expect(document.querySelector('[data-part="content"]')).not.toBeNull()

    pointerDown(outsideNode)
    await flushPromises()
    expect(document.querySelector('[data-part="content"]')).toBeNull()
    expect(outerDismiss).not.toHaveBeenCalled()

    // Because v-if removed GhostPopoverContent's layer from layerStack, Escape
    // now reaches the lower layer instead of being swallowed by a hidden popover.
    pressKey('Escape')
    expect(outerDismiss).toHaveBeenCalledTimes(1)
  })

  it('closes nested popovers one layer at a time on Escape and outside click', async () => {
    const wrapper = mountAttached(
      defineComponent({
        setup() {
          return () =>
            h(GhostPopover, null, {
              default: () => [
                h(
                  GhostPopoverTrigger,
                  { 'data-testid': 'outer-trigger' },
                  () => 'Outer',
                ),
                h(
                  GhostPopoverContent,
                  { 'data-testid': 'outer-content' },
                  () => [
                    h('p', { 'data-testid': 'outer-text' }, 'Outer body'),
                    h(GhostPopover, null, {
                      default: () => [
                        h(
                          GhostPopoverTrigger,
                          { 'data-testid': 'inner-trigger' },
                          () => 'Inner',
                        ),
                        h(
                          GhostPopoverContent,
                          { 'data-testid': 'inner-content' },
                          () => h('p', 'Inner body'),
                        ),
                      ],
                    }),
                  ],
                ),
              ],
            })
        },
      }),
    )

    const outerTrigger = wrapper.get('[data-testid="outer-trigger"]')
    await outerTrigger.trigger('click')
    await flushPromises()
    expect(
      document.querySelector('[data-testid="outer-content"]'),
    ).not.toBeNull()

    const innerTrigger = document.querySelector<HTMLElement>(
      '[data-testid="inner-trigger"]',
    )
    innerTrigger?.click()
    await flushPromises()
    expect(
      document.querySelector('[data-testid="inner-content"]'),
    ).not.toBeNull()

    // First Escape closes only the inner popover.
    pressKey('Escape')
    await flushPromises()
    expect(document.querySelector('[data-testid="inner-content"]')).toBeNull()
    expect(
      document.querySelector('[data-testid="outer-content"]'),
    ).not.toBeNull()

    // Second Escape closes the outer popover.
    pressKey('Escape')
    await flushPromises()
    expect(document.querySelector('[data-testid="outer-content"]')).toBeNull()
  })

  it('portals to body by default, supports portal=false, and supports as=GhostButton & non-button tags', async () => {
    const triggerRef = ref<GhostPopoverTriggerExposed | null>(null)
    const contentRef = ref<GhostPopoverContentExposed | null>(null)

    const inlineWrapper = mountAttached(
      defineComponent({
        setup() {
          return () =>
            h('div', { 'data-testid': 'host-box' }, [
              h(GhostPopover, null, {
                default: () => [
                  h(
                    GhostPopoverTrigger,
                    { ref: triggerRef, as: GhostButton },
                    () => 'Button host',
                  ),
                  h(
                    GhostPopoverContent,
                    { ref: contentRef, portal: false },
                    () => 'Inline content',
                  ),
                ],
              }),
            ])
        },
      }),
    )

    expect(triggerRef.value?.element).toBeInstanceOf(HTMLButtonElement)
    await inlineWrapper.get('[data-part="trigger"]').trigger('click')
    await flushPromises()

    const hostBox = inlineWrapper.get('[data-testid="host-box"]').element
    const inlineContent = inlineWrapper.get('[data-part="content"]').element
    expect(hostBox.contains(inlineContent)).toBe(true)
    expect(contentRef.value?.element).toBe(inlineContent)
    inlineWrapper.unmount()

    // Non-button trigger tag supports Enter and Space keyboard activation and disabled.
    const disabled = ref(true)
    const customTag = mountAttached(
      defineComponent({
        setup() {
          return () =>
            h(GhostPopover, null, {
              default: () => [
                h(
                  GhostPopoverTrigger,
                  { as: 'div', disabled: disabled.value },
                  () => 'Div trigger',
                ),
                h(GhostPopoverContent, null, () => 'Opened'),
              ],
            })
        },
      }),
    )

    const divTrigger = customTag.get('[data-part="trigger"]')
    expect(divTrigger.attributes('role')).toBe('button')
    expect(divTrigger.attributes('aria-disabled')).toBe('true')
    await divTrigger.trigger('click')
    await flushPromises()
    expect(document.querySelector('[data-part="content"]')).toBeNull()

    disabled.value = false
    await nextTick()
    expect(divTrigger.attributes('tabindex')).toBe('0')
    pressKey('Enter', divTrigger.element)
    await flushPromises()
    expect(document.querySelector('[data-part="content"]')).not.toBeNull()
  })

  it('exposes useGhostPopover state, actions, and deterministic IDs', async () => {
    const { useGhostPopover } = await import('./use-ghost-popover')
    const changes: boolean[] = []
    let api: ReturnType<typeof useGhostPopover> | undefined

    mountAttached(
      defineComponent({
        setup() {
          api = useGhostPopover({
            defaultOpen: false,
            onOpenChange: (next) => changes.push(next),
          })
          return () => h('div', api?.triggerId.value)
        },
      }),
    )

    expect(api?.isOpen.value).toBe(false)
    expect(api?.triggerId.value).toMatch(/^ghost-popover-trigger-/)
    expect(api?.contentId.value).toMatch(/^ghost-popover-content-/)

    api?.open()
    expect(api?.isOpen.value).toBe(true)
    api?.open() // Idempotent when already open.
    expect(changes).toEqual([true])

    api?.close()
    expect(api?.isOpen.value).toBe(false)
    api?.toggle()
    expect(api?.isOpen.value).toBe(true)
    expect(changes).toEqual([true, false, true])
  })

  it('merges consumer classes (string, array, object, CSS Module) with ghost-popover-content', async () => {
    const active = ref(true)
    const moduleStyles = { surface: 'PopoverModule_surface__abc123' }
    const wrapper = mountAttached(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostPopover,
              { defaultOpen: true },
              {
                default: () => [
                  h(GhostPopoverTrigger, null, () => 'Toggle'),
                  h(
                    GhostPopoverContent,
                    {
                      id: 'popover-class-merge',
                      portal: false,
                      class: [
                        'consumer-surface',
                        { 'is-active': active.value, 'is-hidden': false },
                        [moduleStyles.surface],
                      ],
                    },
                    () => 'Body',
                  ),
                ],
              },
            )
        },
      }),
    )

    await flushPromises()
    await nextTick()

    const content = wrapper.get('#popover-class-merge')
    expect(content.classes()).toContain('ghost-popover-content')
    expect(content.classes()).toContain('consumer-surface')
    expect(content.classes()).toContain('is-active')
    expect(content.classes()).not.toContain('is-hidden')
    expect(content.classes()).toContain('PopoverModule_surface__abc123')

    active.value = false
    await nextTick()
    expect(content.classes()).toContain('ghost-popover-content')
    expect(content.classes()).not.toContain('is-active')
  })

  describe('portaled Tab order', () => {
    function tab(target: EventTarget, init: KeyboardEventInit = {}) {
      const event = new KeyboardEvent('keydown', {
        key: 'Tab',
        bubbles: true,
        cancelable: true,
        ...init,
      })
      target.dispatchEvent(event)
      return event
    }

    async function mountTabFixture(stops: number) {
      mountAttached(
        defineComponent({
          setup() {
            return () =>
              h('div', [
                h('button', { id: 'tab-before' }, 'Before'),
                h(GhostPopover, null, {
                  default: () => [
                    h(GhostPopoverTrigger, { id: 'tab-trigger' }, () => 'Open'),
                    h(GhostPopoverContent, { id: 'tab-content' }, () =>
                      Array.from({ length: stops }, (_, index) =>
                        h(
                          'button',
                          { id: `tab-stop-${String(index)}` },
                          `Stop ${String(index)}`,
                        ),
                      ),
                    ),
                  ],
                }),
                h('button', { id: 'tab-after' }, 'After'),
              ])
          },
        }),
      )
      await flushPromises()
      const trigger = document.getElementById('tab-trigger')
      if (!trigger) throw new Error('missing trigger')
      trigger.focus()
      trigger.click()
      await flushPromises()
      await nextTick()
      const get = (id: string) => {
        const element = document.getElementById(id)
        if (!element) throw new Error(`missing #${id}`)
        return element
      }
      return { trigger, get }
    }

    it('routes all four edges through the trigger and stays open', async () => {
      const { trigger, get } = await mountTabFixture(2)
      expect(document.activeElement).toBe(get('tab-stop-0'))

      get('tab-stop-1').focus()
      expect(tab(get('tab-stop-1')).defaultPrevented).toBe(true)
      expect(document.activeElement).toBe(get('tab-after'))
      expect(trigger.getAttribute('aria-expanded')).toBe('true')

      expect(tab(get('tab-after'), { shiftKey: true }).defaultPrevented).toBe(
        true,
      )
      expect(document.activeElement).toBe(get('tab-stop-1'))

      get('tab-stop-0').focus()
      tab(get('tab-stop-0'), { shiftKey: true })
      expect(document.activeElement).toBe(trigger)

      tab(trigger)
      expect(document.activeElement).toBe(get('tab-stop-0'))
      expect(trigger.getAttribute('aria-expanded')).toBe('true')

      // Between the content's own stops the browser moves focus.
      expect(tab(get('tab-stop-0')).defaultPrevented).toBe(false)
    })

    it('skips content with no stops in both directions', async () => {
      const { trigger, get } = await mountTabFixture(0)
      expect(document.activeElement).toBe(get('tab-content'))

      tab(get('tab-content'))
      expect(document.activeElement).toBe(get('tab-after'))

      trigger.focus()
      // Browser default from the trigger already reaches the stop after it.
      expect(tab(trigger).defaultPrevented).toBe(false)

      tab(get('tab-after'), { shiftKey: true })
      expect(document.activeElement).toBe(trigger)

      get('tab-content').focus()
      tab(get('tab-content'), { shiftKey: true })
      expect(document.activeElement).toBe(trigger)
    })

    it('leaves the key alone when prevented, composing, or chorded', async () => {
      const { get } = await mountTabFixture(2)
      const last = get('tab-stop-1')
      last.focus()
      const prevent = (event: Event) => {
        event.preventDefault()
      }
      last.addEventListener('keydown', prevent, { once: true })
      tab(last)
      expect(document.activeElement).toBe(last)

      for (const init of [
        { isComposing: true },
        { altKey: true },
        { ctrlKey: true },
        { metaKey: true },
      ]) {
        expect(tab(last, init).defaultPrevented).toBe(false)
        expect(document.activeElement).toBe(last)
      }
    })

    it('leaves Shift+Tab to the browser when the trigger cannot take focus', async () => {
      const { trigger, get } = await mountTabFixture(2)
      const first = get('tab-stop-0')
      first.focus()
      trigger.setAttribute('disabled', '')
      const event = tab(first, { shiftKey: true })
      expect(event.defaultPrevented).toBe(false)
      trigger.removeAttribute('disabled')
      expect(tab(first, { shiftKey: true }).defaultPrevented).toBe(true)
      expect(document.activeElement).toBe(trigger)
    })

    it('excludes a nested portaled popover when the outer trigger is the last stop', async () => {
      mountAttached(
        defineComponent({
          setup() {
            return () =>
              h('div', [
                h('button', { id: 'nest-before' }, 'Before'),
                h(GhostPopover, null, {
                  default: () => [
                    h(GhostPopoverTrigger, { id: 'nest-outer' }, () => 'Outer'),
                    h(GhostPopoverContent, null, () => [
                      h(GhostPopover, null, {
                        default: () => [
                          h(
                            GhostPopoverTrigger,
                            { id: 'nest-inner' },
                            () => 'Inner',
                          ),
                          h(GhostPopoverContent, null, () => [
                            h('button', { id: 'nest-a' }, 'A'),
                            h('button', { id: 'nest-b' }, 'B'),
                          ]),
                        ],
                      }),
                    ]),
                  ],
                }),
              ])
          },
        }),
      )
      await flushPromises()
      const get = (id: string) => {
        const element = document.getElementById(id)
        if (!element) throw new Error(`missing #${id}`)
        return element
      }
      get('nest-outer').click()
      await flushPromises()
      await nextTick()
      expect(document.activeElement).toBe(get('nest-inner'))
      get('nest-inner').click()
      await flushPromises()
      await nextTick()
      expect(document.activeElement).toBe(get('nest-a'))

      const last = get('nest-b')
      last.focus()
      // Nothing follows the outer trigger, so the browser keeps the key
      // instead of looping back to the inner content's first stop.
      expect(tab(last).defaultPrevented).toBe(false)
      expect(document.activeElement).toBe(last)
    })

    it('registers no document Tab handling while closed', async () => {
      const { trigger, get } = await mountTabFixture(2)
      pressKey('Escape')
      await flushPromises()
      expect(document.getElementById('tab-content')).toBeNull()
      expect(document.activeElement).toBe(trigger)
      expect(tab(trigger).defaultPrevented).toBe(false)
      expect(document.activeElement).toBe(trigger)
      expect(get('tab-after')).toBeTruthy()
    })
  })
})
