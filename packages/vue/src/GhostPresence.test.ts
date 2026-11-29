import { flushPromises, mount } from '@vue/test-utils'
import { createSSRApp, defineComponent, h, nextTick, onUpdated, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { GhostPresenceSlotProps } from './ghost-presence'
import GhostPortal from './GhostPortal.vue'
import GhostPresence from './GhostPresence.vue'

const pendingExits: (() => void)[] = []

/** One controllable running exit animation targeting `element`. */
function exitAnimation(element: Element): Animation[] {
  let finish!: () => void
  const finished = new Promise<void>((resolve) => {
    finish = resolve
  })
  pendingExits.push(finish)
  return [
    {
      effect: {
        target: element,
        pseudoElement: null,
        getComputedTiming: () => ({
          endTime: 120,
          localTime: 0,
          iterations: 1,
        }),
        getTiming: () => ({}),
      },
      finished,
      playState: 'running',
      playbackRate: 1,
    } as unknown as Animation,
  ]
}

beforeEach(() => {
  // One controllable exit transition on any `.surface` element. Installed on
  // `Element` so SVG surfaces get it too, as they do in browsers.
  Element.prototype.getAnimations = function getAnimations(this: Element) {
    return this.matches('.surface') ? exitAnimation(this) : []
  }
})

afterEach(() => {
  pendingExits.length = 0
  Reflect.deleteProperty(Element.prototype, 'getAnimations')
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

async function finishExits(): Promise<void> {
  for (const finish of pendingExits.splice(0)) {
    finish()
  }
  await flushPromises()
}

describe('GhostPresence', () => {
  it('decorates a single root, merges the consumer ref, and emits exitComplete once', async () => {
    const present = ref(false)
    const consumerRef = ref<HTMLElement | null>(null)
    const onExitComplete = vi.fn()
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostPresence,
              { present: present.value, onExitComplete },
              {
                default: () =>
                  h(
                    'aside',
                    {
                      class: 'surface',
                      ref: consumerRef,
                      style: { color: 'red' },
                    },
                    'Panel',
                  ),
              },
            )
        },
      }),
      { attachTo: document.body },
    )
    expect(wrapper.find('.surface').exists()).toBe(false)

    present.value = true
    await nextTick()
    const surface = wrapper.get('.surface').element
    expect(consumerRef.value).toBe(surface)
    expect(surface.getAttribute('data-state')).toBe('open')
    expect(surface.hasAttribute('inert')).toBe(false)

    present.value = false
    await nextTick()
    expect(wrapper.get('.surface').element).toBe(surface)
    expect(surface.getAttribute('data-state')).toBe('closed')
    expect(surface.hasAttribute('inert')).toBe(true)
    expect((surface as HTMLElement).style.pointerEvents).toBe('none')
    expect((surface as HTMLElement).style.color).toBe('red')

    await finishExits()
    expect(wrapper.find('.surface').exists()).toBe(false)
    expect(onExitComplete).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it('preserves consumer inert, pointer-events and data-state across a reopen', async () => {
    const present = ref(true)
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostPresence,
              { present: present.value },
              {
                default: () =>
                  h('div', {
                    class: 'surface',
                    inert: true,
                    'data-state': 'custom',
                    style: { pointerEvents: 'auto' },
                  }),
              },
            )
        },
      }),
      { attachTo: document.body },
    )
    await nextTick()
    const surface = wrapper.get('.surface').element as HTMLElement
    expect(surface.getAttribute('data-state')).toBe('custom')

    present.value = false
    await nextTick()
    expect(surface.style.pointerEvents).toBe('none')

    present.value = true
    await nextTick()
    expect(wrapper.get('.surface').element).toBe(surface)
    expect(surface.hasAttribute('inert')).toBe(true)
    expect(surface.style.pointerEvents).toBe('auto')
    await finishExits()
    expect(wrapper.find('.surface').exists()).toBe(true)
    wrapper.unmount()
  })

  it('exposes slot props and waits on a manually bound surface inside GhostPortal', async () => {
    const present = ref(true)
    const seen: GhostPresenceSlotProps[] = []
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(GhostPortal, null, () =>
              h(
                GhostPresence,
                { present: present.value },
                {
                  default: (props: GhostPresenceSlotProps) => {
                    seen.push(props)
                    return [
                      h('div', { class: 'scrim', 'data-state': props.state }),
                      h('div', {
                        class: 'surface',
                        ref: props.setElement,
                        'data-state': props.state,
                        inert: props.exiting || undefined,
                      }),
                    ]
                  },
                },
              ),
            )
        },
      }),
      { attachTo: document.body },
    )
    await nextTick()
    expect(seen.at(-1)).toMatchObject({
      present: true,
      phase: 'open',
      state: 'open',
      exiting: false,
    })

    present.value = false
    await nextTick()
    expect(seen.at(-1)).toMatchObject({
      present: false,
      phase: 'exiting',
      state: 'closed',
      exiting: true,
    })
    const surface = document.querySelector('.surface')
    expect(surface?.parentElement).toBe(document.body)
    expect(surface?.hasAttribute('inert')).toBe(true)

    await finishExits()
    expect(document.querySelector('.surface')).toBeNull()
    expect(document.querySelector('.scrim')).toBeNull()
    wrapper.unmount()
  })

  it('warns with GHOST014 once and unmounts immediately when a fragment binds no surface', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const present = ref(true)
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostPresence,
              { present: present.value },
              {
                default: () => [
                  h('div', { class: 'surface' }),
                  h('div', { class: 'second' }),
                ],
              },
            )
        },
      }),
      { attachTo: document.body },
    )
    await nextTick()
    present.value = false
    await nextTick()
    expect(document.querySelector('.surface')).toBeNull()
    present.value = true
    await nextTick()
    present.value = false
    await nextTick()
    const calls = warn.mock.calls.filter((call) =>
      String(call[0]).includes('GHOST014'),
    )
    expect(calls).toHaveLength(1)
    wrapper.unmount()
  })

  it('emits exitComplete only after the departing node is disconnected', async () => {
    const present = ref(true)
    const observed: { connected: boolean; inDocument: boolean }[] = []
    let surface: Element | null = null
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostPresence,
              {
                present: present.value,
                // A synchronous listener, as a consumer would write it.
                onExitComplete: () => {
                  observed.push({
                    connected: surface?.isConnected ?? false,
                    inDocument: document.querySelector('.surface') !== null,
                  })
                },
              },
              { default: () => h('div', { class: 'surface' }) },
            )
        },
      }),
      { attachTo: document.body },
    )
    await nextTick()
    surface = wrapper.get('.surface').element
    present.value = false
    await nextTick()
    expect(surface.isConnected).toBe(true)

    await finishExits()
    expect(observed).toEqual([{ connected: false, inDocument: false }])
    wrapper.unmount()
  })

  it('retains a direct <svg> root through its exit and removes it on completion', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const present = ref(true)
    const onExitComplete = vi.fn()
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostPresence,
              { present: present.value, onExitComplete },
              {
                default: () =>
                  h('svg', { class: 'surface', viewBox: '0 0 10 10' }, [
                    h('circle', { cx: 5, cy: 5, r: 4 }),
                  ]),
              },
            )
        },
      }),
      { attachTo: document.body },
    )
    await nextTick()
    const surface = wrapper.get('.surface').element
    expect(surface).toBeInstanceOf(SVGElement)
    expect(surface.getAttribute('data-state')).toBe('open')

    present.value = false
    await nextTick()
    expect(wrapper.get('.surface').element).toBe(surface)
    expect(surface.getAttribute('data-state')).toBe('closed')
    expect((surface as SVGElement).style.pointerEvents).toBe('none')
    expect(onExitComplete).not.toHaveBeenCalled()

    await finishExits()
    expect(surface.isConnected).toBe(false)
    expect(onExitComplete).toHaveBeenCalledTimes(1)
    // A resolved SVG surface is a bound surface, not a GHOST014 fragment.
    expect(
      warn.mock.calls.some((call) => String(call[0]).includes('GHOST014')),
    ).toBe(false)
    wrapper.unmount()
  })

  it('retains a single-root component whose root is an <svg> until its exit completes', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    // The decorated ref receives the component instance, so the surface
    // resolves through its `$el`, an `SVGElement`.
    const AnimatedIcon = defineComponent({
      setup() {
        return () =>
          h('svg', { class: 'surface', viewBox: '0 0 10 10' }, [
            h('path', { d: 'M1 1h8v8H1z' }),
          ])
      },
    })
    const present = ref(true)
    const onExitComplete = vi.fn()
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostPresence,
              { present: present.value, onExitComplete },
              { default: () => h(AnimatedIcon) },
            )
        },
      }),
      { attachTo: document.body },
    )
    await nextTick()
    const surface = wrapper.get('.surface').element
    expect(surface).toBeInstanceOf(SVGElement)

    present.value = false
    await nextTick()
    expect(wrapper.get('.surface').element).toBe(surface)
    expect(surface.getAttribute('data-state')).toBe('closed')
    expect(onExitComplete).not.toHaveBeenCalled()

    await finishExits()
    expect(surface.isConnected).toBe(false)
    expect(onExitComplete).toHaveBeenCalledTimes(1)
    expect(
      warn.mock.calls.some((call) => String(call[0]).includes('GHOST014')),
    ).toBe(false)
    wrapper.unmount()
  })

  it.each([
    [
      'inheritAttrs: false',
      defineComponent({
        inheritAttrs: false,
        setup() {
          return () =>
            h('div', { class: 'surface', style: { pointerEvents: 'auto' } })
        },
      }),
    ],
    [
      'consumed as props',
      defineComponent({
        props: {
          dataState: { type: String, default: undefined },
          inert: Boolean,
          style: { type: Object, default: undefined },
        },
        setup() {
          return () =>
            h('div', { class: 'surface', style: { pointerEvents: 'auto' } })
        },
      }),
    ],
  ])(
    'decorates a component root that does not forward attributes (%s)',
    async (_label, Panel) => {
      // Only a closed surface runs its exit motion, as with real
      // `[data-state='closed']` CSS, so a missing data-state would unmount it.
      Element.prototype.getAnimations = function getAnimations(this: Element) {
        return this.matches('.surface[data-state="closed"]')
          ? exitAnimation(this)
          : []
      }
      const present = ref(true)
      const onExitComplete = vi.fn()
      const wrapper = mount(
        defineComponent({
          setup() {
            return () =>
              h(
                GhostPresence,
                { present: present.value, onExitComplete },
                { default: () => h(Panel) },
              )
          },
        }),
        { attachTo: document.body },
      )
      await nextTick()
      const surface = wrapper.get('.surface').element as HTMLElement
      expect(surface.getAttribute('data-state')).toBe('open')
      expect(surface.hasAttribute('inert')).toBe(false)

      present.value = false
      await nextTick()
      expect(wrapper.get('.surface').element).toBe(surface)
      expect(surface.getAttribute('data-state')).toBe('closed')
      expect(surface.hasAttribute('inert')).toBe(true)
      expect(surface.style.pointerEvents).toBe('none')

      present.value = true
      await nextTick()
      expect(wrapper.get('.surface').element).toBe(surface)
      expect(surface.getAttribute('data-state')).toBe('open')
      expect(surface.hasAttribute('inert')).toBe(false)
      expect(surface.style.pointerEvents).toBe('auto')

      present.value = false
      await nextTick()
      expect(surface.getAttribute('data-state')).toBe('closed')
      expect(onExitComplete).not.toHaveBeenCalled()
      await finishExits()
      expect(surface.isConnected).toBe(false)
      expect(onExitComplete).toHaveBeenCalledTimes(1)
      wrapper.unmount()
    },
  )

  it('keeps guarding a non-forwarding component root through the exit and leaves the child its own inert', async () => {
    const pointerEvents = ref('auto')
    const ownInert = ref(false)
    const Panel = defineComponent({
      inheritAttrs: false,
      setup() {
        return () =>
          h('div', {
            class: 'surface',
            style: { pointerEvents: pointerEvents.value },
            inert: ownInert.value || undefined,
          })
      },
    })
    const present = ref(true)
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostPresence,
              { present: present.value },
              { default: () => h(Panel) },
            )
        },
      }),
      { attachTo: document.body },
    )
    await nextTick()
    const surface = wrapper.get('.surface').element as HTMLElement

    present.value = false
    await nextTick()
    expect(surface.hasAttribute('inert')).toBe(true)
    expect(surface.style.pointerEvents).toBe('none')

    // The child's own state changes while the exit is still running. The
    // guard stays in force until the exit ends.
    pointerEvents.value = 'all'
    ownInert.value = true
    await nextTick()
    await flushPromises()
    expect(surface.style.pointerEvents).toBe('none')
    expect(surface.hasAttribute('inert')).toBe(true)

    present.value = true
    await nextTick()
    expect(wrapper.get('.surface').element).toBe(surface)
    // GhostPresence replays nothing from the exit. The reopen re-renders the
    // child (its fallthrough attributes change), and that render writes its
    // current value again.
    expect(surface.style.pointerEvents).toBe('all')
    // An inert the child set itself is the child's and stays.
    expect(surface.hasAttribute('inert')).toBe(true)

    // The child re-applies its own values afterwards.
    ownInert.value = false
    pointerEvents.value = 'visible'
    await nextTick()
    expect(surface.hasAttribute('inert')).toBe(false)
    expect(surface.style.pointerEvents).toBe('visible')
    wrapper.unmount()
  })

  it.each([
    ['object', (value: string) => ({ pointerEvents: value })],
    ['string', (value: string) => `pointer-events: ${value}`],
  ])(
    'restores the exit-start pointer-events when a non-forwarding component renders none during the exit (%s style)',
    async (_label, styleFor) => {
      const pointerEvents = ref('auto')
      const Panel = defineComponent({
        inheritAttrs: false,
        setup() {
          return () =>
            h('div', {
              class: 'surface',
              style: styleFor(pointerEvents.value),
            })
        },
      })
      const present = ref(true)
      const wrapper = mount(
        defineComponent({
          setup() {
            return () =>
              h(
                GhostPresence,
                { present: present.value },
                { default: () => h(Panel) },
              )
          },
        }),
        { attachTo: document.body },
      )
      await nextTick()
      const surface = wrapper.get('.surface').element as HTMLElement

      present.value = false
      await nextTick()
      // Same value as the guard, so the DOM shows no change.
      pointerEvents.value = 'none'
      await nextTick()
      await flushPromises()
      expect(surface.style.pointerEvents).toBe('none')

      // The reopen render writes `none` again, which cannot be told apart
      // from the guard's own `none`. GhostPresence owned the value for the
      // whole exit, so the one captured at exit start comes back.
      present.value = true
      await nextTick()
      expect(surface.style.pointerEvents).toBe('auto')

      // The child re-applies its own value on a later render.
      pointerEvents.value = 'all'
      await nextTick()
      expect(surface.style.pointerEvents).toBe('all')
      wrapper.unmount()
    },
  )

  it('keeps data-state="closed" on a non-forwarding component root that updates its own data-state during the exit', async () => {
    // Exit motion keyed to the closed state, as with real
    // `[data-state='closed']` CSS.
    Element.prototype.getAnimations = function getAnimations(this: Element) {
      return this.matches('.surface[data-state="closed"]')
        ? exitAnimation(this)
        : []
    }
    const childState = ref('idle')
    const Panel = defineComponent({
      inheritAttrs: false,
      setup() {
        return () =>
          h('div', { class: 'surface', 'data-state': childState.value })
      },
    })
    const present = ref(true)
    const onExitComplete = vi.fn()
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostPresence,
              { present: present.value, onExitComplete },
              { default: () => h(Panel) },
            )
        },
      }),
      { attachTo: document.body },
    )
    await nextTick()
    const surface = wrapper.get('.surface').element as HTMLElement
    expect(surface.getAttribute('data-state')).toBe('open')

    present.value = false
    await nextTick()
    expect(surface.getAttribute('data-state')).toBe('closed')

    // The child's own state changes while the exit runs.
    childState.value = 'busy'
    await nextTick()
    await flushPromises()
    expect(surface.getAttribute('data-state')).toBe('closed')
    expect(surface.isConnected).toBe(true)
    expect(onExitComplete).not.toHaveBeenCalled()

    // Reopen uses GhostPresence's own value again.
    present.value = true
    await nextTick()
    expect(wrapper.get('.surface').element).toBe(surface)
    expect(surface.getAttribute('data-state')).toBe('open')

    present.value = false
    await nextTick()
    expect(surface.getAttribute('data-state')).toBe('closed')
    await finishExits()
    expect(surface.isConnected).toBe(false)
    expect(onExitComplete).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it('re-applies inert when a non-forwarding component removes it during the exit', async () => {
    const ownInert = ref(false)
    const Panel = defineComponent({
      inheritAttrs: false,
      setup() {
        return () =>
          h('div', { class: 'surface', inert: ownInert.value || undefined })
      },
    })
    const present = ref(true)
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostPresence,
              { present: present.value },
              { default: () => h(Panel) },
            )
        },
      }),
      { attachTo: document.body },
    )
    await nextTick()
    const surface = wrapper.get('.surface').element as HTMLElement

    present.value = false
    await nextTick()
    ownInert.value = true
    await nextTick()
    await flushPromises()
    // The child now drops the inert it took over; the exit guard returns.
    ownInert.value = false
    await nextTick()
    await flushPromises()
    expect(surface.hasAttribute('inert')).toBe(true)
    expect(surface.style.pointerEvents).toBe('none')

    present.value = true
    await nextTick()
    expect(surface.hasAttribute('inert')).toBe(false)
    wrapper.unmount()
  })

  it('re-guards a non-forwarding component root on a parent re-render during the exit', async () => {
    const pointerEvents = ref('auto')
    const Panel = defineComponent({
      inheritAttrs: false,
      setup() {
        return () =>
          h('div', {
            class: 'surface',
            style: { pointerEvents: pointerEvents.value },
          })
      },
    })
    const present = ref(true)
    const label = ref('a')
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostPresence,
              { present: present.value, 'data-label': label.value },
              { default: () => h(Panel, { label: label.value }) },
            )
        },
      }),
      { attachTo: document.body },
    )
    await nextTick()
    const surface = wrapper.get('.surface').element as HTMLElement

    present.value = false
    await nextTick()
    pointerEvents.value = 'all'
    await nextTick()
    // A parent re-render during the exit re-applies the guard.
    label.value = 'b'
    await nextTick()
    expect(surface.style.pointerEvents).toBe('none')
    expect(surface.hasAttribute('inert')).toBe(true)

    // The child's reopen render writes its own current value.
    present.value = true
    await nextTick()
    expect(surface.style.pointerEvents).toBe('all')
    expect(surface.hasAttribute('inert')).toBe(false)
    wrapper.unmount()
  })

  it('waits on an <svg> root through the computed-style fallback without getAnimations()', async () => {
    Reflect.deleteProperty(Element.prototype, 'getAnimations')
    // jsdom does not cascade motion longhands; the fallback reads only these.
    const original = window.getComputedStyle.bind(window)
    vi.spyOn(window, 'getComputedStyle').mockImplementation((element) => {
      if (element.matches('.surface')) {
        return {
          transitionProperty: 'opacity',
          transitionDuration: '200ms',
        } as unknown as CSSStyleDeclaration
      }
      return original(element)
    })
    const present = ref(true)
    const onExitComplete = vi.fn()
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostPresence,
              { present: present.value, onExitComplete },
              { default: () => h('svg', { class: 'surface' }) },
            )
        },
      }),
      { attachTo: document.body },
    )
    await nextTick()
    const surface = wrapper.get('.surface').element
    present.value = false
    await nextTick()
    expect(surface.isConnected).toBe(true)

    surface.dispatchEvent(
      new TransitionEvent('transitionend', { propertyName: 'opacity' }),
    )
    await flushPromises()
    expect(surface.isConnected).toBe(false)
    expect(onExitComplete).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it('emits exitComplete once when the slot reopens and recloses before the deferred emit', async () => {
    // A surface with no exit motion completes in the close flush. The parent
    // then reopens and recloses inside that same flush, so the first exit's
    // node never unmounts and only the final exit may be reported.
    const present = ref(true)
    const onExitComplete = vi.fn()
    let toggles = 0
    const wrapper = mount(
      defineComponent({
        setup() {
          onUpdated(() => {
            if (toggles < 2) {
              toggles += 1
              present.value = !present.value
            }
          })
          return () =>
            h(
              GhostPresence,
              { present: present.value, onExitComplete },
              { default: () => h('div', { class: 'still' }) },
            )
        },
      }),
      { attachTo: document.body },
    )
    await nextTick()
    expect(wrapper.find('.still').exists()).toBe(true)

    present.value = false
    await flushPromises()
    expect(toggles).toBe(2)
    expect(present.value).toBe(false)
    expect(wrapper.find('.still').exists()).toBe(false)
    expect(onExitComplete).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it('does not emit exitComplete when a reopen interrupts the exit', async () => {
    const present = ref(true)
    const onExitComplete = vi.fn()
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostPresence,
              { present: present.value, onExitComplete },
              { default: () => h('div', { class: 'surface' }) },
            )
        },
      }),
      { attachTo: document.body },
    )
    await nextTick()
    const surface = wrapper.get('.surface').element
    present.value = false
    await nextTick()
    present.value = true
    await nextTick()
    // The stale exit settles after the reopen; it must stay silent.
    await finishExits()
    expect(onExitComplete).not.toHaveBeenCalled()
    expect(wrapper.get('.surface').element).toBe(surface)
    expect(surface.getAttribute('data-state')).toBe('open')
    wrapper.unmount()
  })

  it('unmounts at once when disabled and on owner unmount without emitting', async () => {
    const present = ref(true)
    const disabled = ref(true)
    const visible = ref(true)
    const onExitComplete = vi.fn()
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            visible.value
              ? h(
                  GhostPresence,
                  {
                    present: present.value,
                    disabled: disabled.value,
                    onExitComplete,
                  },
                  { default: () => h('div', { class: 'surface' }) },
                )
              : null
        },
      }),
      { attachTo: document.body },
    )
    await nextTick()
    present.value = false
    await nextTick()
    expect(wrapper.find('.surface').exists()).toBe(false)
    expect(onExitComplete).not.toHaveBeenCalled()

    disabled.value = false
    present.value = true
    await nextTick()
    present.value = false
    await nextTick()
    expect(wrapper.find('.surface').exists()).toBe(true)
    visible.value = false
    await nextTick()
    await finishExits()
    expect(document.querySelector('.surface')).toBeNull()
    expect(onExitComplete).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('renders on the server without browser globals and hydrates without mismatch', async () => {
    const App = defineComponent({
      setup() {
        return () =>
          h('main', [
            h(GhostPresence, { present: true }, () =>
              h('p', { class: 'surface' }, 'Open'),
            ),
            h(GhostPresence, { present: false }, () =>
              h('p', { class: 'hidden' }, 'Closed'),
            ),
          ])
      },
    })
    const html = await renderToString(createSSRApp(App))
    expect(html).toContain('<p class="surface" data-state="open">Open</p>')
    expect(html).not.toContain('Closed')
    expect(html).not.toContain('inert')

    const container = document.createElement('div')
    container.innerHTML = html
    document.body.append(container)
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    createSSRApp(App).mount(container)
    expect(
      warn.mock.calls.some((call) => String(call[0]).includes('mismatch')),
    ).toBe(false)
  })
})
