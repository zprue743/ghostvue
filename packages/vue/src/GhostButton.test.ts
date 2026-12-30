import { flushPromises, mount } from '@vue/test-utils'
import { createSSRApp, defineComponent, h, nextTick, onMounted, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
  type MockInstance,
} from 'vitest'

import GhostButton from './GhostButton.vue'
import GhostDialog from './GhostDialog.vue'
import GhostDialogTrigger from './GhostDialogTrigger.vue'
import GhostVisuallyHidden from './GhostVisuallyHidden.vue'
import type { GhostButtonExposed } from './ghost-button'

describe('GhostButton', () => {
  it('renders native button semantics and defaults to a non-submitting type', () => {
    const wrapper = mount(GhostButton, { slots: { default: 'Save' } })

    expect(wrapper.get('button').attributes('type')).toBe('button')
    expect(wrapper.get('button').classes()).toContain('ghost-button')
    expect(wrapper.get('button').attributes('data-part')).toBe('root')
    expect(wrapper.text()).toBe('Save')
  })

  // The styling contract (docs/architecture/styling.md): data-part and
  // data-state are the public styling API. Absent data-state means the idle
  // state, so `[data-state]` selectors never match an idle button. The
  // manifest cross-check lives in tests/integration/component-manifest.test.ts.
  it('exposes the documented data-part and data-state hooks in every state', () => {
    const cases = [
      { props: {}, state: undefined, disabled: undefined },
      { props: { disabled: true }, state: 'disabled', disabled: '' },
      { props: { loading: true }, state: 'loading', disabled: undefined },
      // Loading wins data-state; native disabled still reports unavailability.
      {
        props: { disabled: true, loading: true },
        state: 'loading',
        disabled: '',
      },
    ] as const

    for (const { props, state, disabled } of cases) {
      const button = mount(GhostButton, {
        props,
        slots: { default: 'Save' },
      }).get('button')

      expect(button.attributes('data-part')).toBe('root')
      expect(button.attributes('data-state')).toBe(state)
      expect(button.attributes('disabled')).toBe(disabled)
      // Button has no extra data-* hooks; disabled is native plus data-state.
      expect(button.attributes('data-disabled')).toBeUndefined()
    }
  })

  it('forwards native attributes and listeners to the button', () => {
    const onClick = vi.fn()
    const wrapper = mount(GhostButton, {
      attrs: {
        'aria-describedby': 'save-help',
        class: 'action',
        formaction: '/settings',
        name: 'intent',
        onClick,
        value: 'save',
      },
      slots: { default: 'Save' },
    })

    const button = wrapper.get('button')
    button.element.click()

    expect(button.attributes('aria-describedby')).toBe('save-help')
    expect(button.attributes('formaction')).toBe('/settings')
    expect(button.attributes('name')).toBe('intent')
    expect(button.attributes('value')).toBe('save')
    expect(button.classes()).toContain('ghost-button')
    expect(button.classes()).toContain('action')
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('prevents activation while disabled', () => {
    const onClick = vi.fn()
    const wrapper = mount(GhostButton, {
      attrs: { onClick },
      props: { disabled: true },
      slots: { default: 'Save' },
    })

    const button = wrapper.get('button')
    button.element.click()

    expect(button.attributes()).toHaveProperty('disabled')
    expect(button.attributes('data-state')).toBe('disabled')
    expect(onClick).not.toHaveBeenCalled()
  })

  it('prevents loading activation without discarding focus', async () => {
    const onClick = vi.fn()
    const wrapper = mount(GhostButton, {
      attachTo: document.body,
      attrs: { onClick },
      slots: { default: 'Save' },
    })
    const button = wrapper.get('button')

    button.element.focus()
    await wrapper.setProps({ loading: true })
    button.element.click()

    expect(button.attributes()).not.toHaveProperty('disabled')
    expect(button.attributes('aria-disabled')).toBe('true')
    expect(button.attributes('data-state')).toBe('loading')
    expect(document.activeElement).toBe(button.element)
    expect(onClick).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('prevents native form submission while loading', () => {
    const onSubmit = vi.fn((event: Event) => {
      event.preventDefault()
    })
    const wrapper = mount({
      setup() {
        return () =>
          h('form', { onSubmit }, [
            h(GhostButton, { loading: true, type: 'submit' }, () => 'Save'),
          ])
      },
    })

    wrapper.get('button').element.click()

    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('marks loading state without replacing the accessible content', () => {
    const wrapper = mount(GhostButton, {
      props: { loading: true },
      slots: { default: 'Save changes' },
    })

    const button = wrapper.get('button')
    expect(button.attributes('aria-busy')).toBe('true')
    expect(button.attributes('aria-disabled')).toBe('true')
    expect(button.attributes('data-state')).toBe('loading')
    expect(button.text()).toBe('Save changes')
  })

  it('supports an icon-only accessible name through forwarded attributes', () => {
    const wrapper = mount(GhostButton, {
      attrs: { 'aria-label': 'Close dialog' },
      slots: { default: '<svg aria-hidden="true"></svg>' },
    })

    expect(wrapper.get('button').attributes('aria-label')).toBe('Close dialog')
  })

  it('exposes the native element and focus controls', () => {
    const wrapper = mount(GhostButton, {
      attachTo: document.body,
      slots: { default: 'Save' },
    })
    const exposed = wrapper.vm as unknown as GhostButtonExposed

    exposed.focus()
    expect(exposed.element).toBe(wrapper.get('button').element)
    expect(document.activeElement).toBe(exposed.element)

    exposed.blur()
    expect(document.activeElement).not.toBe(exposed.element)
    wrapper.unmount()
  })

  it('renders deterministic native markup during SSR', async () => {
    const html = await renderToString(
      h(GhostButton, { disabled: true, type: 'submit' }),
    )

    expect(html).toContain('class="ghost-button"')
    expect(html).toContain('type="submit"')
    expect(html).toContain('disabled')
    expect(html).not.toContain('aria-busy')
  })
})

describe('GhostButton accessible name warning', () => {
  const icon = () => h('svg', { 'aria-hidden': 'true' }, [h('path')])
  let warn: MockInstance<typeof console.warn>

  beforeEach(() => {
    warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    warn.mockRestore()
    document.body.innerHTML = ''
  })

  function nameWarnings(): string[] {
    return warn.mock.calls
      .map((args) => String(args[0]))
      .filter((message) => message.includes('GHOST161'))
  }

  async function mountButton(
    attrs: Record<string, unknown>,
    content?: () => unknown,
  ) {
    mount(() => h(GhostButton, attrs, content && { default: content }), {
      attachTo: document.body,
    })
    await flushPromises()
  }

  it('warns once, with the fix and the markup, for a nameless icon button', async () => {
    const loading = ref(false)
    mount(
      () =>
        h(GhostButton, { class: 'row-delete', loading: loading.value }, icon),
      { attachTo: document.body },
    )
    await flushPromises()

    expect(nameWarnings()).toHaveLength(1)
    expect(nameWarnings()[0]).toContain('aria-label')
    expect(nameWarnings()[0]).toContain('GhostVisuallyHidden')
    expect(nameWarnings()[0]).toContain('row-delete')

    loading.value = true
    await flushPromises()
    expect(nameWarnings()).toHaveLength(1)
  })

  it('shortens long markup in the message', async () => {
    await mountButton({ 'data-long': 'x'.repeat(5000) }, icon)

    expect(nameWarnings()).toHaveLength(1)
    expect(nameWarnings()[0]?.length).toBeLessThan(800)
  })

  it.each<[string, Record<string, unknown>, (() => unknown)?]>([
    ['no content', {}],
    ['a blank aria-label', { 'aria-label': ' ' }, icon],
    ['aria-hidden text', {}, () => h('span', { 'aria-hidden': 'true' }, 'x')],
    ['hidden text', {}, () => h('span', { hidden: true }, 'Save')],
    ['an image without alt text', {}, () => h('img', { alt: '' })],
    ['alt on the button', { alt: 'Close' }, icon],
    ['alt on an SVG', {}, () => h('svg', { alt: 'Close' })],
    [
      'SVG metadata',
      {},
      () => h('svg', [h('desc', 'Made in an editor'), h('style', '.a{}')]),
    ],
  ])('warns for %s', async (_case, attrs, content) => {
    await mountButton(attrs, content)

    expect(nameWarnings()).toHaveLength(1)
  })

  it.each<[string, Record<string, unknown>, (() => unknown)?]>([
    ['text', {}, () => 'Save'],
    ['nested text', {}, () => [icon(), h('span', 'Save')]],
    ['aria-label', { 'aria-label': 'Close' }, icon],
    ['aria-labelledby', { 'aria-labelledby': 'heading' }, icon],
    ['title', { title: 'Close' }, icon],
    [
      'GhostVisuallyHidden text',
      {},
      () => [icon(), h(GhostVisuallyHidden, () => 'Close')],
    ],
    ['an image with alt text', {}, () => h('img', { alt: 'Close' })],
    ['a labelled icon', {}, () => h('svg', { 'aria-label': 'Close' })],
    ['an SVG title', {}, () => h('svg', [h('title', 'Close')])],
    // Assistive technology never reaches these, so they need no name.
    ['a hidden button', { 'aria-hidden': 'true' }, icon],
  ])('stays silent for %s', async (_case, attrs, content) => {
    await mountButton(attrs, content)

    expect(nameWarnings()).toEqual([])
  })

  it('accepts a name from a wrapping or associated label', async () => {
    mount(
      () => [
        h('label', ['Theme', h(GhostButton, icon)]),
        h('label', { for: 'density' }, 'Density'),
        h(GhostButton, { id: 'density' }, icon),
      ],
      { attachTo: document.body },
    )
    await flushPromises()
    expect(nameWarnings()).toEqual([])

    mount(() => h('label', [h(GhostButton, icon)]), {
      attachTo: document.body,
    })
    await flushPromises()
    expect(nameWarnings()).toHaveLength(1)
  })

  it('accepts text from an icon element with an open shadow root', async () => {
    await mountButton({}, () =>
      h('x-icon', {
        onVnodeBeforeMount: (vnode: { el: unknown }) => {
          const root = (vnode.el as HTMLElement).attachShadow({ mode: 'open' })
          root.innerHTML = '<span>Close</span>'
        },
      }),
    )

    expect(nameWarnings()).toEqual([])
  })

  it('waits for a name that a parent adds when it mounts', async () => {
    const Parent = defineComponent(() => {
      const label = ref<string>()
      onMounted(() => {
        label.value = 'Use dark mode'
      })
      return () => h(GhostButton, { 'aria-label': label.value }, icon)
    })
    mount(Parent, { attachTo: document.body })
    await flushPromises()

    expect(nameWarnings()).toEqual([])
  })

  it('skips a button that is gone before the check', async () => {
    const wrapper = mount(() => h(GhostButton, icon), {
      attachTo: document.body,
    })
    wrapper.unmount()
    await flushPromises()

    expect(nameWarnings()).toEqual([])
  })

  it('logs nothing on the server and warns once after hydration', async () => {
    const App = defineComponent(() => () => h(GhostButton, icon))
    const html = await renderToString(createSSRApp(App))
    await nextTick()
    expect(warn).not.toHaveBeenCalled()

    document.body.innerHTML = `<div id="app">${html}</div>`
    const app = createSSRApp(App)
    app.mount('#app')
    await flushPromises()
    expect(warn).toHaveBeenCalledTimes(1)
    expect(nameWarnings()).toHaveLength(1)
    app.unmount()
  })

  it('stays silent in production', async () => {
    vi.stubEnv('NODE_ENV', 'production')
    await mountButton({}, icon)

    expect(nameWarnings()).toEqual([])
  })
})

describe('GhostButton link attributes', () => {
  let warn: MockInstance<typeof console.warn>

  beforeEach(() => {
    warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
  })

  afterEach(() => {
    warn.mockRestore()
  })

  const linkWarnings = () =>
    warn.mock.calls
      .map((args) => String(args[0]))
      .filter((message) => message.includes('GHOST295'))

  it.each(['as', 'href', 'to'])('warns once for %s', async (attribute) => {
    const label = ref('Press')
    mount(() =>
      h(GhostButton, { [attribute]: '/press' }, { default: () => label.value }),
    )
    label.value = 'Press kit'
    await nextTick()

    expect(linkWarnings()).toHaveLength(1)
    expect(linkWarnings()[0]).toContain(`received ${attribute},`)
  })

  it('warns when an href arrives later', async () => {
    const href = ref<string>()
    mount(() =>
      h(GhostButton, { href: href.value }, { default: () => 'Press' }),
    )
    expect(linkWarnings()).toHaveLength(0)

    href.value = '/press'
    await nextTick()
    href.value = '/other'
    await nextTick()

    expect(linkWarnings()).toHaveLength(1)
  })

  it('stays quiet for an ordinary button and as a trigger target', () => {
    mount(() => h(GhostButton, null, { default: () => 'Save' }))
    mount(() =>
      h(GhostDialog, null, {
        default: () =>
          h(GhostDialogTrigger, { as: GhostButton }, () => 'Open dialog'),
      }),
    )

    expect(linkWarnings()).toHaveLength(0)
  })
})
