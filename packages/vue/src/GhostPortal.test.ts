import { flushPromises, mount } from '@vue/test-utils'
import {
  createSSRApp,
  defineComponent,
  h,
  nextTick,
  onMounted,
  ref,
  shallowRef,
} from 'vue'
import { renderToString } from 'vue/server-renderer'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { formatGhostCodeMessage } from './dev-codes'
import GhostPortal from './GhostPortal.vue'

const attached: ReturnType<typeof mount>[] = []

afterEach(() => {
  for (const wrapper of attached) {
    wrapper.unmount()
  }
  attached.length = 0
  document.body.innerHTML = ''
})

describe('GhostPortal', () => {
  it('renders inline during SSR without touching document', async () => {
    const query = vi.spyOn(document, 'querySelector')
    const Comp = defineComponent({
      setup() {
        return () =>
          h(
            GhostPortal,
            { to: 'body', defer: true },
            { default: () => h('div', { 'data-testid': 'content' }, 'Hello') },
          )
      },
    })

    const html = await renderToString(createSSRApp(Comp))
    expect(html).toContain('Hello')
    expect(query).not.toHaveBeenCalled()
    query.mockRestore()
  })

  it('teleports content to document.body by default after mount and cleans up on unmount', async () => {
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h('div', { 'data-testid': 'host' }, [
              h(GhostPortal, null, {
                default: () =>
                  h('div', { 'data-testid': 'teleported' }, 'Portal Body'),
              }),
            ])
        },
      }),
      { attachTo: document.body },
    )
    attached.push(wrapper)

    await nextTick()

    const host = wrapper.get('[data-testid="host"]').element
    const teleported = document.body.querySelector('[data-testid="teleported"]')
    expect(teleported).not.toBeNull()
    expect(teleported?.textContent).toBe('Portal Body')
    expect(host.contains(teleported)).toBe(false)

    wrapper.unmount()
    expect(document.body.querySelector('[data-testid="teleported"]')).toBeNull()
  })

  it('supports custom selector targets, defer for later siblings, and reactive disabled', async () => {
    const disabled = ref(true)

    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h('div', { 'data-testid': 'host' }, [
              h(
                GhostPortal,
                {
                  to: '#late-portal-target',
                  disabled: disabled.value,
                  defer: true,
                },
                {
                  default: () =>
                    h('span', { 'data-testid': 'item' }, 'Deferred Item'),
                },
              ),
              h('div', { id: 'late-portal-target' }),
            ])
        },
      }),
      { attachTo: document.body },
    )
    attached.push(wrapper)

    await nextTick()
    const target = wrapper.get('#late-portal-target').element
    expect(target.querySelector('[data-testid="item"]')).toBeNull()
    expect(wrapper.get('[data-testid="host"]').element.textContent).toContain(
      'Deferred Item',
    )

    disabled.value = false
    await nextTick()
    await nextTick()
    expect(target.querySelector('[data-testid="item"]')?.textContent).toBe(
      'Deferred Item',
    )
  })

  it('renders inline without errors when to is null', async () => {
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h('div', { 'data-testid': 'host' }, [
              h(
                GhostPortal,
                { to: null },
                {
                  default: () =>
                    h('span', { 'data-testid': 'inline' }, 'Inline fallback'),
                },
              ),
            ])
        },
      }),
      { attachTo: document.body },
    )
    attached.push(wrapper)

    await nextTick()
    expect(
      wrapper
        .get('[data-testid="host"]')
        .find('[data-testid="inline"]')
        .exists(),
    ).toBe(true)
  })

  describe('order of portals that share a target', () => {
    /** Mounts a portal inside a portal in one pass, as an already-open dialog holding a list does. */
    function mountNested(initialTo: string | HTMLElement) {
      const to = shallowRef(initialTo)
      const outerDisabled = ref(false)
      const innerDisabled = ref(false)
      const wrapper = mount(
        defineComponent({
          setup() {
            return () =>
              h('section', [
                h(
                  GhostPortal,
                  { to: to.value, disabled: outerDisabled.value },
                  {
                    default: () =>
                      h('div', { 'data-order': 'outer' }, [
                        h(
                          GhostPortal,
                          { to: to.value, disabled: innerDisabled.value },
                          {
                            default: () => h('div', { 'data-order': 'inner' }),
                          },
                        ),
                      ]),
                  },
                ),
                h(
                  GhostPortal,
                  { to: to.value },
                  { default: () => h('div', { 'data-order': 'sibling' }) },
                ),
              ])
          },
        }),
        { attachTo: document.body },
      )
      attached.push(wrapper)
      return { wrapper, to, outerDisabled, innerDisabled }
    }

    function orderIn(target: Element) {
      return [...target.querySelectorAll(':scope > [data-order]')].map((el) =>
        el.getAttribute('data-order'),
      )
    }

    it.each(['body', 'a selector', 'an element'])(
      'places a nested portal after the one that contains it when both mount together in %s',
      async (kind) => {
        const tray = document.createElement('div')
        tray.id = 'tray'
        document.body.append(tray)
        const target = kind === 'body' ? document.body : tray
        const { wrapper } = mountNested(
          kind === 'an element' ? tray : kind === 'body' ? 'body' : '#tray',
        )
        await flushPromises()

        expect(orderIn(target)).toEqual(['outer', 'sibling', 'inner'])

        wrapper.unmount()
        attached.length = 0
        expect(orderIn(target)).toEqual([])
        expect(tray.childNodes).toHaveLength(0)
      },
    )

    it('leaves nothing behind when it is removed before its first move', async () => {
      const wrapper = mount(
        defineComponent({
          setup() {
            const shown = ref(true)
            onMounted(() => {
              shown.value = false
            })
            return () =>
              shown.value
                ? h(GhostPortal, () => h('div', { 'data-order': 'gone' }))
                : null
          },
        }),
        { attachTo: document.body },
      )
      attached.push(wrapper)
      await flushPromises()
      expect(document.querySelector('[data-order]')).toBeNull()
    })

    it('moves a portal to the end of the target each time it is enabled', async () => {
      const { innerDisabled } = mountNested('body')
      await flushPromises()

      innerDisabled.value = true
      await flushPromises()
      expect(orderIn(document.body)).toEqual(['outer', 'sibling'])

      innerDisabled.value = false
      await flushPromises()
      expect(orderIn(document.body)).toEqual(['outer', 'sibling', 'inner'])
    })

    it('keeps a nested portal after its container when the container is disabled and enabled again', async () => {
      const { wrapper, outerDisabled } = mountNested('body')
      await flushPromises()

      outerDisabled.value = true
      await flushPromises()
      expect(orderIn(document.body)).toEqual(['sibling', 'inner'])
      expect(orderIn(wrapper.get('section').element)).toEqual(['outer'])

      outerDisabled.value = false
      await flushPromises()
      expect(orderIn(document.body)).toEqual(['sibling', 'outer', 'inner'])
    })

    it('keeps a nested portal after its container when both change target together', async () => {
      const tray = document.createElement('div')
      document.body.append(tray)
      const { to } = mountNested('body')
      await flushPromises()

      to.value = tray
      await flushPromises()
      expect(orderIn(document.body)).toEqual([])
      expect(orderIn(tray)).toEqual(['outer', 'sibling', 'inner'])
    })
  })

  describe('selector target that does not resolve on first render', () => {
    function mountPortal(options: {
      to: () => string
      defer?: boolean
      lateTarget?: boolean
    }) {
      const wrapper = mount(
        defineComponent({
          setup() {
            return () =>
              h('div', { 'data-testid': 'host' }, [
                h(
                  GhostPortal,
                  { to: options.to(), defer: options.defer ?? false },
                  {
                    default: () =>
                      h('span', { 'data-testid': 'item' }, 'Portal item'),
                  },
                ),
                options.lateTarget ? h('div', { id: 'late-target' }) : null,
              ])
          },
        }),
        { attachTo: document.body },
      )
      attached.push(wrapper)
      return wrapper
    }

    function portalWarnings(warn: { mock: { calls: unknown[][] } }) {
      return warn.mock.calls
        .map((call) => String(call[0]))
        .filter((message) => message.includes('[ghostvue GHOST123]'))
    }

    it.each([
      { name: 'matches nothing', to: '#missing-target', defer: false },
      {
        name: 'matches nothing with defer',
        to: '#missing-target',
        defer: true,
      },
      {
        name: 'is rendered later in the same tree without defer',
        to: '#late-target',
        defer: false,
        lateTarget: true,
      },
    ])(
      'keeps the content inline and warns once when the selector $name',
      async ({ to, defer, lateTarget }) => {
        const warn = vi
          .spyOn(console, 'warn')
          .mockImplementation(() => undefined)
        const errors: unknown[] = []
        const wrapper = mount(
          defineComponent({
            setup() {
              return () =>
                h('section', [
                  h(
                    GhostPortal,
                    { to, defer },
                    {
                      default: () =>
                        h('span', { 'data-testid': 'item' }, 'Portal item'),
                    },
                  ),
                  lateTarget ? h('div', { id: 'late-target' }) : null,
                ])
            },
          }),
          {
            attachTo: document.body,
            global: { config: { errorHandler: (error) => errors.push(error) } },
          },
        )
        attached.push(wrapper)

        await flushPromises()

        expect(errors).toEqual([])
        expect(
          wrapper.get('section').find('[data-testid="item"]').exists(),
        ).toBe(true)
        if (lateTarget) {
          expect(
            document.querySelector('#late-target [data-testid="item"]'),
          ).toBeNull()
        }
        expect(portalWarnings(warn)).toEqual([
          formatGhostCodeMessage('GHOST123', { target: to }),
        ])
        warn.mockRestore()
      },
    )

    it('teleports once `to` changes to a selector that resolves', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const target = document.createElement('div')
      target.id = 'ready-target'
      document.body.append(target)
      const to = ref('#missing-target')
      const wrapper = mountPortal({ to: () => to.value })

      await flushPromises()
      expect(
        wrapper
          .get('[data-testid="host"]')
          .find('[data-testid="item"]')
          .exists(),
      ).toBe(true)

      to.value = '#ready-target'
      await flushPromises()
      expect(target.querySelector('[data-testid="item"]')).not.toBeNull()
      expect(
        wrapper
          .get('[data-testid="host"]')
          .find('[data-testid="item"]')
          .exists(),
      ).toBe(false)
      expect(portalWarnings(warn)).toHaveLength(1)
      warn.mockRestore()
    })

    it('moves the content back inline when `to` changes to a selector that matches nothing', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const target = document.createElement('div')
      target.id = 'ready-target'
      document.body.append(target)
      const to = ref('#ready-target')
      const wrapper = mountPortal({ to: () => to.value })

      await flushPromises()
      expect(target.querySelector('[data-testid="item"]')).not.toBeNull()

      to.value = '#missing-target'
      await flushPromises()
      expect(target.querySelector('[data-testid="item"]')).toBeNull()
      expect(
        wrapper
          .get('[data-testid="host"]')
          .find('[data-testid="item"]')
          .exists(),
      ).toBe(true)
      expect(portalWarnings(warn)).toEqual([
        formatGhostCodeMessage('GHOST123', { target: '#missing-target' }),
      ])
      warn.mockRestore()
    })

    it('stays inline for the first selector even after that element appears', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const errors: unknown[] = []
      const disabled = ref(false)
      const wrapper = mount(
        defineComponent({
          setup() {
            return () =>
              h('section', [
                h(
                  GhostPortal,
                  { to: '#late-target', disabled: disabled.value },
                  {
                    default: () =>
                      h('span', { 'data-testid': 'item' }, 'Portal item'),
                  },
                ),
                h('div', { id: 'late-target' }),
              ])
          },
        }),
        {
          attachTo: document.body,
          global: { config: { errorHandler: (error) => errors.push(error) } },
        },
      )
      attached.push(wrapper)
      await flushPromises()

      // Vue resolved the selector once, before the element existed, so a
      // later enable must not try to move into the stale null target.
      disabled.value = true
      await flushPromises()
      disabled.value = false
      await flushPromises()

      expect(errors).toEqual([])
      expect(wrapper.get('section').find('[data-testid="item"]').exists()).toBe(
        true,
      )
      expect(portalWarnings(warn)).toHaveLength(1)
      warn.mockRestore()
    })
  })
})
