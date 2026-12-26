import { flushPromises, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import { afterEach, describe, expect, it } from 'vitest'

import GhostCollapsible from './GhostCollapsible.vue'
import GhostCollapsibleContent from './GhostCollapsibleContent.vue'
import GhostCollapsibleTrigger from './GhostCollapsibleTrigger.vue'
import type {
  GhostCollapsibleContentExposed,
  GhostCollapsibleTriggerExposed,
} from './ghost-collapsible'

const attached: ReturnType<typeof mount>[] = []

function mountAttached(component: Parameters<typeof mount>[0]) {
  const wrapper = mount(component, { attachTo: document.body })
  attached.push(wrapper)
  return wrapper
}

afterEach(() => {
  for (const wrapper of attached) {
    wrapper.unmount()
  }
  attached.length = 0
})

describe('GhostCollapsible', () => {
  it('supports uncontrolled open/defaultOpen and controlled open', async () => {
    const uncontrolledUpdates: boolean[] = []
    const uncontrolled = mountAttached(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostCollapsible,
              {
                defaultOpen: false,
                'onUpdate:open': (value: boolean) =>
                  uncontrolledUpdates.push(value),
              },
              {
                default: () => [
                  h(GhostCollapsibleTrigger, null, () => 'Toggle shipment'),
                  h(GhostCollapsibleContent, null, () => 'Shipment details'),
                ],
              },
            )
        },
      }),
    )

    const trigger = uncontrolled.get('[data-part="trigger"]')
    const content = uncontrolled.get('[data-part="content"]')

    expect(trigger.attributes('data-state')).toBe('closed')
    expect(trigger.attributes('aria-expanded')).toBe('false')
    expect(content.attributes('hidden')).toBe('')

    await trigger.trigger('click')
    await flushPromises()

    expect(uncontrolledUpdates).toEqual([true])
    expect(trigger.attributes('data-state')).toBe('open')
    expect(trigger.attributes('aria-expanded')).toBe('true')
    expect(content.attributes('hidden')).toBeUndefined()

    await trigger.trigger('click')
    await flushPromises()
    expect(uncontrolledUpdates).toEqual([true, false])
    expect(content.attributes('hidden')).toBe('')
    expect(content.find('[data-part="content-inner"]').exists()).toBe(false)

    const open = ref(false)
    const controlledUpdates: boolean[] = []
    const controlled = mountAttached(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostCollapsible,
              {
                open: open.value,
                'onUpdate:open': (value: boolean) => {
                  controlledUpdates.push(value)
                  open.value = value
                },
              },
              {
                default: () => [
                  h(GhostCollapsibleTrigger, null, () => 'Controlled'),
                  h(GhostCollapsibleContent, null, () => 'Controlled body'),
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
    expect(controlledTrigger.attributes('aria-expanded')).toBe('true')
  })

  it('wires aria-controls and aria-labelledby between trigger and content', () => {
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(GhostCollapsible, null, {
              default: () => [
                h(GhostCollapsibleTrigger, null, () => 'Row metadata'),
                h(GhostCollapsibleContent, null, () => 'Expanded row body'),
              ],
            })
        },
      }),
    )

    const trigger = wrapper.get('[data-part="trigger"]')
    const content = wrapper.get('[data-part="content"]')
    const controls = trigger.attributes('aria-controls')
    expect(controls).toBeTruthy()
    expect(content.attributes('id')).toBe(controls)
    expect(content.attributes('aria-labelledby')).toBe(trigger.attributes('id'))

    wrapper.unmount()
  })

  it('disables toggling from root disabled and trigger disabled', async () => {
    const rootDisabled = mountAttached(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostCollapsible,
              { disabled: true },
              {
                default: () => [
                  h(GhostCollapsibleTrigger, null, () => 'Root disabled'),
                  h(GhostCollapsibleContent, null, () => 'Hidden'),
                ],
              },
            )
        },
      }),
    )

    const rootTrigger = rootDisabled.get('[data-part="trigger"]')
    expect(rootTrigger.attributes('disabled')).toBe('')
    await rootTrigger.trigger('click')
    await flushPromises()
    expect(rootTrigger.attributes('aria-expanded')).toBe('false')

    const triggerDisabled = mountAttached(
      defineComponent({
        setup() {
          return () =>
            h(GhostCollapsible, null, {
              default: () => [
                h(
                  GhostCollapsibleTrigger,
                  { disabled: true },
                  () => 'Trigger disabled',
                ),
                h(GhostCollapsibleContent, null, () => 'Hidden'),
              ],
            })
        },
      }),
    )

    const localTrigger = triggerDisabled.get('[data-part="trigger"]')
    await localTrigger.trigger('click')
    await flushPromises()
    expect(localTrigger.attributes('aria-expanded')).toBe('false')
  })

  it('exposes element focus and blur from trigger and content', async () => {
    const triggerRef = ref<GhostCollapsibleTriggerExposed | null>(null)
    const contentRef = ref<GhostCollapsibleContentExposed | null>(null)

    const Host = defineComponent({
      setup() {
        return () =>
          h(GhostCollapsible, null, {
            default: () => [
              h(
                GhostCollapsibleTrigger,
                { ref: triggerRef },
                () => 'Focus target',
              ),
              h(
                GhostCollapsibleContent,
                { ref: contentRef, tabindex: -1 },
                () => 'Panel',
              ),
            ],
          })
      },
    })

    const wrapper = mountAttached(Host)
    await flushPromises()

    expect(triggerRef.value?.element).toBe(
      wrapper.get('[data-part="trigger"]').element,
    )
    triggerRef.value?.focus()
    expect(document.activeElement).toBe(triggerRef.value?.element)

    const trigger = wrapper.get('[data-part="trigger"]')
    await trigger.trigger('click')
    await flushPromises()

    expect(contentRef.value?.element).toBe(
      wrapper.get('[data-part="content"]').element,
    )
    contentRef.value?.focus()
    expect(document.activeElement).toBe(contentRef.value?.element)
  })

  it('toggles from a non-button host on Space and Enter', async () => {
    const wrapper = mountAttached(
      defineComponent({
        setup() {
          return () =>
            h(GhostCollapsible, null, {
              default: () => [
                h(
                  GhostCollapsibleTrigger,
                  { as: 'span' },
                  () => 'Keyboard disclosure host',
                ),
                h(GhostCollapsibleContent, null, () => 'Keyboard body'),
              ],
            })
        },
      }),
    )

    const trigger = wrapper.get('[data-part="trigger"]')
    expect(trigger.attributes('role')).toBe('button')
    await trigger.trigger('keydown', { key: ' ' })
    await flushPromises()
    expect(trigger.attributes('aria-expanded')).toBe('true')

    await trigger.trigger('keydown', { key: 'Enter' })
    await flushPromises()
    expect(trigger.attributes('aria-expanded')).toBe('false')
  })

  it('allows consumer aria-label on content without aria-labelledby', () => {
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(GhostCollapsible, null, {
              default: () => [
                h(GhostCollapsibleTrigger, null, () => 'Trigger'),
                h(
                  GhostCollapsibleContent,
                  { 'aria-label': 'Shipment timeline' },
                  () => 'Panel',
                ),
              ],
            })
        },
      }),
    )

    const content = wrapper.get('[data-part="content"]')
    expect(content.attributes('aria-label')).toBe('Shipment timeline')
    expect(content.attributes('aria-labelledby')).toBeUndefined()
    wrapper.unmount()
  })

  it('throws when trigger is rendered outside root', () => {
    expect(() =>
      mount(GhostCollapsibleTrigger, { slots: { default: 'Orphan' } }),
    ).toThrow(/GhostCollapsibleTrigger must be used inside GhostCollapsible/)
  })

  it('renders the themed animation shell only with data-themed on block hosts', () => {
    const themed = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostCollapsible,
              { defaultOpen: true },
              {
                default: () => [
                  h(GhostCollapsibleTrigger, null, () => 'Toggle'),
                  h(
                    GhostCollapsibleContent,
                    { 'data-themed': '' },
                    () => 'Themed body',
                  ),
                ],
              },
            )
        },
      }),
    )
    expect(
      themed
        .get('[data-part="content"]')
        .find('[data-part="content-inner"]')
        .exists(),
    ).toBe(true)
    themed.unmount()

    const listHost = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostCollapsible,
              { defaultOpen: true },
              {
                default: () => [
                  h(GhostCollapsibleTrigger, null, () => 'Toggle'),
                  h(
                    GhostCollapsibleContent,
                    { as: 'ul', 'data-themed': '' },
                    () => h('li', 'Row'),
                  ),
                ],
              },
            )
        },
      }),
    )
    expect(
      listHost
        .get('[data-part="content"]')
        .find('[data-part="content-inner"]')
        .exists(),
    ).toBe(false)
    expect(listHost.get('[data-part="content"]').element.tagName).toBe('UL')
    listHost.unmount()
  })

  it('sets data-animation off when disableAnimation is true', () => {
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostCollapsible,
              { defaultOpen: true },
              {
                default: () => [
                  h(GhostCollapsibleTrigger, null, () => 'Open'),
                  h(
                    GhostCollapsibleContent,
                    { disableAnimation: true },
                    () => 'Still panel',
                  ),
                ],
              },
            )
        },
      }),
    )

    expect(
      wrapper.get('[data-part="content"]').attributes('data-animation'),
    ).toBe('off')
    wrapper.unmount()
  })
})

describe('GhostCollapsible focus on close', () => {
  // jsdom keeps focus in a hidden element, so content under `v-if` stands in
  // for the browser here. Hiding it is covered by the browser test.
  function mountPanel(
    options: {
      template?: string
      themed?: boolean
      afterClose?: () => void
    } = {},
  ) {
    const open = ref(true)
    const disabled = ref(false)
    const wrapper = mountAttached(
      defineComponent({
        components: {
          GhostCollapsible,
          GhostCollapsibleContent,
          GhostCollapsibleTrigger,
        },
        setup: () => ({
          open,
          disabled,
          themed: options.themed ? { 'data-themed': '' } : {},
          close() {
            open.value = false
            options.afterClose?.()
          },
        }),
        template:
          options.template ??
          `<div>
            <GhostCollapsible v-model:open="open" :disabled="disabled">
              <GhostCollapsibleTrigger id="trigger" v-bind="themed">Details</GhostCollapsibleTrigger>
              <GhostCollapsibleContent v-bind="themed">
                <button v-if="open" id="inside" @click="close">Show less</button>
              </GhostCollapsibleContent>
            </GhostCollapsible>
            <input id="outside" />
          </div>`,
      }),
    )
    const get = (id: string) => wrapper.get<HTMLElement>(`#${id}`)
    return { open, disabled, get, wrapper }
  }

  const focused = () => document.activeElement?.id

  it.each([false, true])(
    'moves to the trigger in the same update, themed: %s',
    async (themed) => {
      const { get, open } = mountPanel({ themed })
      get('inside').element.focus()
      open.value = false
      await nextTick()
      expect(focused()).toBe('trigger')
    },
  )

  it('works with the slot toggle, uncontrolled', async () => {
    const { get } = mountPanel({
      template: `<GhostCollapsible v-slot="{ open, toggle }" default-open>
        <GhostCollapsibleTrigger id="trigger">Details</GhostCollapsibleTrigger>
        <GhostCollapsibleContent>
          <button v-if="open" id="inside" @click="toggle">Show less</button>
        </GhostCollapsibleContent>
      </GhostCollapsible>`,
    })
    get('inside').element.focus()
    await get('inside').trigger('click')
    expect(focused()).toBe('trigger')
  })

  it('leaves focus outside the panel alone', async () => {
    const { get, open } = mountPanel()
    get('outside').element.focus()
    open.value = false
    await nextTick()
    expect(focused()).toBe('outside')
  })

  it('leaves focus in a portal opened from the panel alone', async () => {
    const { open } = mountPanel({
      template: `<GhostCollapsible v-model:open="open">
        <GhostCollapsibleTrigger id="trigger">Details</GhostCollapsibleTrigger>
        <GhostCollapsibleContent>
          <Teleport to="body"><input id="portal" /></Teleport>
        </GhostCollapsibleContent>
      </GhostCollapsible>`,
    })
    document.getElementById('portal')?.focus()
    open.value = false
    await nextTick()
    expect(focused()).toBe('portal')
  })

  it.each([
    [
      'in the same handler',
      (focus: () => void) => {
        focus()
      },
    ],
    ['after nextTick', (focus: () => void) => void nextTick(focus)],
  ])('keeps focus the app moved %s', async (_when, run) => {
    const panel = mountPanel({
      afterClose: () => {
        run(() => {
          panel.get('outside').element.focus()
        })
      },
    })
    panel.get('inside').element.focus()
    await panel.get('inside').trigger('click')
    await flushPromises()
    expect(focused()).toBe('outside')
  })

  it('does nothing for a disabled trigger, also a focusable one', async () => {
    const { get, open } = mountPanel({
      template: `<GhostCollapsible v-model:open="open" disabled>
        <GhostCollapsibleTrigger id="trigger" as="div" tabindex="0">Details</GhostCollapsibleTrigger>
        <GhostCollapsibleContent><button v-if="open" id="inside">Less</button></GhostCollapsibleContent>
      </GhostCollapsible>`,
    })
    get('inside').element.focus()
    open.value = false
    await nextTick()
    expect(document.activeElement).toBe(document.body)
  })

  it('does nothing without a trigger', async () => {
    const { get, open } = mountPanel({
      template: `<GhostCollapsible v-model:open="open">
        <GhostCollapsibleContent><button v-if="open" id="inside">Less</button></GhostCollapsibleContent>
      </GhostCollapsible>`,
    })
    get('inside').element.focus()
    open.value = false
    await nextTick()
    expect(document.activeElement).toBe(document.body)
  })

  it('goes to the outer trigger when nested panels close together', async () => {
    const { get, open } = mountPanel({
      template: `<GhostCollapsible v-model:open="open">
        <GhostCollapsibleTrigger id="outer">Outer</GhostCollapsibleTrigger>
        <GhostCollapsibleContent>
          <GhostCollapsible v-model:open="open">
            <GhostCollapsibleTrigger id="inner">Inner</GhostCollapsibleTrigger>
            <GhostCollapsibleContent><button id="inside">Less</button></GhostCollapsibleContent>
          </GhostCollapsible>
        </GhostCollapsibleContent>
      </GhostCollapsible>`,
    })
    get('inside').element.focus()
    open.value = false
    await nextTick()
    expect(focused()).toBe('outer')
  })
})
