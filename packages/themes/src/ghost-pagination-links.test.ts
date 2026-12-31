import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  createSSRApp,
  defineComponent,
  h,
  nextTick,
  ref,
  type Component,
} from 'vue'
import { createMemoryHistory, createRouter, RouterLink } from 'vue-router'
import { renderToString } from 'vue/server-renderer'

import {
  GhostConfigProvider,
  GhostPagination as GhostUnstyledPagination,
  type GhostLinkResolver,
  type GhostPaginationExposed,
} from '@ghostvue/vue'

import { GhostPagination } from './index'

/*
 * Icon slots and page links of the pagination, for the headless component and
 * its themed wrapper (docs/components/pagination-spec.md, "Icons and page links
 * amendment").
 */

const layers: [string, Component][] = [
  ['headless', GhostUnstyledPagination as Component],
  ['themed', GhostPagination as Component],
]

const edges = ['first', 'previous', 'next', 'last'] as const

const getPageHref = (page: number) => `/reports?page=${String(page)}`

const toRouter: GhostLinkResolver = (href) => ({ as: RouterLink, to: href })

function makeRouter() {
  const Page = defineComponent({ render: () => h('p', 'Page') })
  return createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/:path(.*)*', component: Page }],
  })
}

async function show(
  Pagination: Component,
  first: Record<string, unknown>,
  resolveLink?: GhostLinkResolver,
) {
  const router = makeRouter()
  await router.push('/reports?page=2')
  const props = ref<Record<string, unknown>>({
    pageCount: 5,
    modelValue: 2,
    getPageHref,
    ...first,
  })
  const pager = ref<GhostPaginationExposed | null>(null)
  const wrapper = mount(
    () =>
      h(GhostConfigProvider, { resolveLink }, () =>
        h(Pagination, { ...props.value, ref: pager }),
      ),
    { global: { plugins: [router] }, attachTo: document.body },
  )
  return {
    wrapper,
    router,
    pager,
    part: (name: string) => wrapper.get<HTMLElement>(`[data-part="${name}"]`),
    current: () => wrapper.findAll<HTMLElement>('[aria-current]'),
    update: async (next: Record<string, unknown>) => {
      props.value = { ...props.value, ...next }
      await nextTick()
    },
  }
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe.each(layers)('GhostPagination, %s', (_layer, Pagination) => {
  it.each([
    ['buttons', undefined],
    ['links', getPageHref],
  ])('replaces only the glyph of the %s with a slot', (_kind, href) => {
    const props = { pageCount: 5, modelValue: 1, getPageHref: href }
    const plain = mount(Pagination, { props })
    const custom = mount(Pagination, {
      props,
      slots: Object.fromEntries(
        edges.map((edge) => [
          edge,
          () => h('svg', { 'aria-hidden': 'true', class: edge }),
        ]),
      ),
    })
    for (const edge of edges) {
      const before = plain.get(`[data-part="${edge}"]`)
      const after = custom.get(`[data-part="${edge}"]`)
      expect(after.element.tagName).toBe(before.element.tagName)
      expect(after.attributes()).toEqual(before.attributes())
      // The themed one draws its mark.
      const mark = before.find('.ghost-pagination__mark')
      expect(before.text() !== '' || mark.exists()).toBe(true)
      expect(after.find('.ghost-pagination__mark').exists()).toBe(false)
      expect(after.text()).toBe('')
      expect(after.find(`svg.${edge}`).exists()).toBe(true)
    }
  })

  it('gives every control with a destination its address', async () => {
    const { wrapper, part, current } = await show(Pagination, {})
    expect(wrapper.find('button').exists()).toBe(false)
    expect(part('first').attributes()).toEqual({
      'data-part': 'first',
      'aria-label': 'First page',
      href: '/reports?page=1',
    })
    expect(part('previous').attributes('href')).toBe('/reports?page=1')
    expect(part('next').attributes('href')).toBe('/reports?page=3')
    expect(part('last').attributes('href')).toBe('/reports?page=5')
    expect(
      wrapper.findAll('[data-part="page"]').map((el) => el.attributes('href')),
    ).toEqual([1, 2, 3, 4, 5].map(getPageHref))
    expect(current().map((el) => el.text())).toEqual(['2'])
  })

  it.each([
    [1, ['first', 'previous']],
    [5, ['next', 'last']],
  ])('has no address behind the edge on page %i', async (page, parts) => {
    const href = vi.fn(getPageHref)
    const { part } = await show(
      Pagination,
      { modelValue: page, getPageHref: href },
      toRouter,
    )
    for (const name of parts) {
      expect(part(name).element.tagName).toBe('A')
      expect(part(name).attributes()).toMatchObject({
        role: 'link',
        'aria-disabled': 'true',
        'data-disabled': '',
        tabindex: '0',
      })
      expect(part(name).attributes('href')).toBeUndefined()
    }
    const asked = href.mock.calls.map(([asked]) => asked)
    expect(Math.min(...asked)).toBe(1)
    expect(Math.max(...asked)).toBe(5)
  })

  it('takes every address and tab stop away while it is disabled', async () => {
    const { wrapper, pager, current } = await show(Pagination, {
      disabled: true,
    })
    const links = wrapper.findAll('a')
    expect(links).toHaveLength(9)
    for (const link of links) {
      expect(link.attributes('href')).toBeUndefined()
      expect(link.attributes('aria-disabled')).toBe('true')
      expect(link.attributes('tabindex')).toBe('-1')
    }
    expect(current().map((el) => el.text())).toEqual(['2'])
    pager.value?.focus()
    expect(document.activeElement).toBe(document.body)
  })

  it('goes through the router, marks one page and emits nothing', async () => {
    const onUpdate = vi.fn()
    const { current, part, router } = await show(
      Pagination,
      { 'onUpdate:modelValue': onUpdate },
      toRouter,
    )
    // Vue Router itself marks every `?page=n` link as the current page.
    expect(current().map((el) => el.text())).toEqual(['2'])
    await part('next').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.fullPath).toBe('/reports?page=3')
    expect(onUpdate).not.toHaveBeenCalled()
  })

  it('emits nothing for a native link', async () => {
    const onUpdate = vi.fn()
    const { part } = await show(Pagination, {
      'onUpdate:modelValue': onUpdate,
    })
    let prevented: boolean | undefined
    document.addEventListener(
      'click',
      (event) => {
        prevented = event.defaultPrevented
        event.preventDefault()
      },
      { once: true },
    )
    await part('next').trigger('click')
    expect(prevented).toBe(false)
    expect(onUpdate).not.toHaveBeenCalled()
  })

  it('makes a new tab from the resolver safe', async () => {
    const { part, wrapper } = await show(Pagination, {}, (href) => ({
      as: 'a',
      href: `/en${href}`,
      target: '_blank',
    }))
    expect(part('next').attributes()).toMatchObject({
      href: '/en/reports?page=3',
      rel: 'noopener noreferrer',
    })
    expect(wrapper.text()).not.toContain('new tab')
  })

  it.each([
    ['a router', toRouter, 'page'],
    ['native anchors', undefined, 'previous'],
  ])(
    'keeps focus when Previous reaches page 1 with %s',
    async (_name, resolver, focused) => {
      const { part, update, pager } = await show(Pagination, {}, resolver)
      part('previous').element.focus()
      await update({ modelValue: 1 })
      expect(document.activeElement).toBe(part(focused).element)
      pager.value?.blur()
      expect(document.activeElement).toBe(document.body)
    },
  )

  it('returns to the current page after it was disabled', async () => {
    const { current, part, update } = await show(Pagination, {}, toRouter)
    part('next').element.focus()
    await update({ disabled: true })
    await update({ disabled: false })
    expect(document.activeElement).toBe(current()[0]?.element)
  })

  it('hydrates routed page links without a mismatch', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    async function createApp() {
      const app = createSSRApp({
        render: () =>
          h(GhostConfigProvider, { resolveLink: toRouter }, () =>
            h(Pagination, { pageCount: 5, modelValue: 2, getPageHref }),
          ),
      })
      const router = makeRouter()
      app.use(router)
      await router.push('/reports?page=2')
      return app
    }
    const host = document.createElement('div')
    host.innerHTML = await renderToString(await createApp())
    document.body.append(host)
    expect(host.innerHTML).toContain('href="/reports?page=3"')
    expect(host.querySelectorAll('[aria-current]')).toHaveLength(1)
    const app = await createApp()
    app.mount(host)
    await nextTick()
    expect(warn).not.toHaveBeenCalled()
    expect(error).not.toHaveBeenCalled()
    app.unmount()
    warn.mockRestore()
    error.mockRestore()
  })
})
