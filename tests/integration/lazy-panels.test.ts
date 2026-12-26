/** @vitest-environment jsdom */

import { mount } from '@vue/test-utils'
import {
  defineComponent,
  nextTick,
  onMounted,
  onUnmounted,
  ref,
  type Component,
} from 'vue'
import { afterEach, describe, expect, it } from 'vitest'

import * as themed from '../../packages/themes/src/index'
import * as headless from '../../packages/vue/src/index'
import { expectSsrHydration } from '../support/ssr-hydration'

/*
 * `lazy` on the panels of tabs, collapsibles and accordions, from both
 * packages. The rules are in docs/components/tabs-spec.md#tabs-lazy.
 */

const lazy = ref(true)
const log: string[] = []

/** Panel content that records its life and holds a draft. */
const Probe = defineComponent({
  props: { name: { type: String, required: true } },
  setup(props) {
    onMounted(() => log.push(`+${props.name}`))
    onUnmounted(() => log.push(`-${props.name}`))
  },
  template: `<input :aria-label="name" />`,
})

const wrappers: { unmount: () => void }[] = []

afterEach(() => {
  for (const wrapper of wrappers.splice(0)) wrapper.unmount()
  log.length = 0
  lazy.value = true
})

function render(component: Component) {
  const wrapper = mount(component, { attachTo: document.body })
  wrappers.push(wrapper)
  return wrapper
}

const packages = [
  ['@ghostvue/vue', headless],
  ['@ghostvue/themes', themed],
] as const

function tabs(parts: (typeof packages)[number][1], rootProps = '') {
  const model = ref<string | undefined>('a')
  const component = defineComponent({
    components: { ...(parts as unknown as Record<string, Component>), Probe },
    setup: () => ({ lazy, model }),
    template: `<div><GhostTabs ${rootProps}>
      <GhostTabsList aria-label="Reports">
        <GhostTabsTrigger v-for="v in ['a', 'b', 'c']" :key="v" :id="'tab-' + v" :value="v">{{ v }}</GhostTabsTrigger>
      </GhostTabsList>
      <GhostTabsContent v-for="v in ['a', 'b', 'c']" :key="v" :value="v" :lazy="lazy">
        <Probe :name="v" />
      </GhostTabsContent>
    </GhostTabs></div>`,
  })
  return { component, model }
}

function collapsible(parts: (typeof packages)[number][1]) {
  const open = ref(false)
  const component = defineComponent({
    components: { ...(parts as unknown as Record<string, Component>), Probe },
    setup: () => ({ lazy, open }),
    template: `<div><GhostCollapsible v-model:open="open">
      <GhostCollapsibleTrigger data-themed>Details</GhostCollapsibleTrigger>
      <GhostCollapsibleContent data-themed :lazy="lazy"><Probe name="a" /></GhostCollapsibleContent>
    </GhostCollapsible></div>`,
  })
  return { component, open }
}

function accordion(parts: (typeof packages)[number][1]) {
  return defineComponent({
    components: { ...(parts as unknown as Record<string, Component>), Probe },
    setup: () => ({ lazy }),
    template: `<div><GhostAccordion default-value="a" type="single" collapsible>
      <GhostAccordionItem v-for="v in ['a', 'b']" :key="v" :value="v">
        <GhostAccordionTrigger>{{ v }}</GhostAccordionTrigger>
        <GhostAccordionContent :lazy="lazy"><Probe :name="v" /></GhostAccordionContent>
      </GhostAccordionItem>
    </GhostAccordion></div>`,
  })
}

/** Every `aria-controls` names an element of the page. */
async function expectControls(
  wrapper: ReturnType<typeof render>,
  count: number,
): Promise<void> {
  await nextTick()
  const root = wrapper.element as HTMLElement
  const controls = [...root.querySelectorAll('[aria-controls]')]
  expect(controls).toHaveLength(count)
  for (const control of controls) {
    const id = control.getAttribute('aria-controls') ?? ''
    expect(root.querySelector(`[id="${id}"]`), id).not.toBeNull()
  }
}

describe.each(packages)('lazy panels of %s', (_name, parts) => {
  it('creates every panel at once without lazy', () => {
    lazy.value = false
    render(tabs(parts).component)
    render(collapsible(parts).component)
    render(accordion(parts))
    expect(log).toEqual(['+a', '+b', '+c', '+a', '+a', '+b'])
  })

  it.each([
    ['the first tab by default', ''],
    ['default-value', 'default-value="a"'],
    ['v-model', 'v-model="model"'],
  ])('creates tab content once, starting from %s', async (_case, rootProps) => {
    const { component } = tabs(parts, rootProps)
    const wrapper = render(component)
    await expectControls(wrapper, 3)
    expect(log).toEqual(['+a'])

    // In the update that selects it, so there is no empty frame.
    await wrapper.get('#tab-c').trigger('click')
    expect(log).toEqual(['+a', '+c'])

    const draft = wrapper.get<HTMLInputElement>('[aria-label="c"]')
    draft.element.value = 'typed'
    wrapper.get<HTMLElement>('#tab-c').element.focus()
    await wrapper.get('#tab-c').trigger('keydown', { key: 'ArrowLeft' })
    expect(log).toEqual(['+a', '+c', '+b'])

    await wrapper.get('#tab-c').trigger('click')
    expect(log).toEqual(['+a', '+c', '+b'])
    expect(
      wrapper.get<HTMLInputElement>('[aria-label="c"]').element.value,
    ).toBe('typed')
  })

  it('creates tab content for a value set by the app', async () => {
    const { component, model } = tabs(parts, 'v-model="model"')
    render(component)
    model.value = 'b'
    await nextTick()
    expect(log).toEqual(['+a', '+b'])
  })

  it('creates collapsible content on first open and keeps it', async () => {
    const { component, open } = collapsible(parts)
    const wrapper = render(component)
    await expectControls(wrapper, 1)
    expect(log).toEqual([])
    for (const next of [true, false, true]) {
      open.value = next
      await nextTick()
      expect(log).toEqual(['+a'])
    }
  })

  it('creates accordion content on first open and keeps it', async () => {
    const wrapper = render(accordion(parts))
    await expectControls(wrapper, 2)
    expect(log).toEqual(['+a'])
    const second = wrapper.findAll('[data-part="trigger"]')[1]
    await second?.trigger('click')
    await second?.trigger('click')
    expect(log).toEqual(['+a', '+b'])
  })

  it('destroys nothing when lazy changes, and creates the rest when it goes off', async () => {
    lazy.value = false
    const { component } = tabs(parts)
    render(component)
    render(collapsible(parts).component)
    lazy.value = true
    await nextTick()
    expect(log).toEqual(['+a', '+b', '+c', '+a'])

    log.length = 0
    render(accordion(parts))
    expect(log).toEqual(['+a'])
    lazy.value = false
    await nextTick()
    expect(log).toEqual(['+a', '+b'])
  })

  it.each([
    ['', 'a'],
    ['default-value="b"', 'b'],
    ['model-value="c"', 'c'],
  ])(
    'renders only the selected tab on the server: "%s"',
    async (rootProps, name) => {
      await expectSsrHydration(tabs(parts, rootProps).component, {
        assertServerHtml: (html) => {
          expect(html.match(/<input[^>]*>/g)).toEqual([
            expect.stringContaining(`aria-label="${name}"`),
          ])
        },
      })
    },
  )

  it.each([false, true])(
    'hydrates a collapsible that starts open: %s',
    async (isOpen) => {
      const { component, open } = collapsible(parts)
      open.value = isOpen
      await expectSsrHydration(component, {
        assertServerHtml: (html) => {
          expect(html.includes('<input')).toBe(isOpen)
        },
      })
    },
  )
})
