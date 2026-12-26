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

import * as headless from '@ghostvue/vue'
import type { GhostLinkResolver } from '@ghostvue/vue'

import * as themed from './index'

/*
 * Router links of the breadcrumb, for the headless parts and their themed
 * wrappers (docs/components/breadcrumb-spec.md, "Router links and long trails
 * amendment").
 */

const layers: [string, typeof headless | typeof themed][] = [
  ['headless', headless],
  ['themed', themed],
]

const Marked = defineComponent({
  inheritAttrs: false,
  setup: (_, { attrs, slots }) => {
    return () => h('a', { ...attrs, 'data-router': '' }, slots['default']?.())
  },
})

function trail(
  parts: typeof headless | typeof themed,
  link: Record<string, unknown>,
  resolveLink?: GhostLinkResolver,
) {
  return h(headless.GhostConfigProvider, { resolveLink }, () =>
    h(parts.GhostBreadcrumb as Component, null, () =>
      h(parts.GhostBreadcrumbList as Component, null, () =>
        h(parts.GhostBreadcrumbItem as Component, null, () =>
          h(parts.GhostBreadcrumbLink as Component, link, () => 'Reports'),
        ),
      ),
    ),
  )
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe.each(layers)('router links in the %s breadcrumb', (_, parts) => {
  const show = (
    link: Record<string, unknown>,
    resolveLink?: GhostLinkResolver,
  ) =>
    mount(() => trail(parts, link, resolveLink)).get<HTMLElement>(
      '[data-part="link"]',
    )

  it('asks the resolver for a plain link and merges what it returns', () => {
    const resolveLink = vi.fn<GhostLinkResolver>((href) => ({
      as: Marked,
      to: href,
      class: 'from-router',
      title: 'Router',
      lang: 'en',
    }))
    const link = show(
      { href: '/reports', class: 'from-app', title: 'App', target: '_self' },
      resolveLink,
    )

    expect(resolveLink).toHaveBeenCalledWith('/reports')
    expect(link.attributes()).toMatchObject({
      'data-router': '',
      to: '/reports',
      title: 'App',
      lang: 'en',
    })
    expect(link.classes().sort()).toEqual([
      'from-app',
      'from-router',
      'ghost-breadcrumb-link',
    ])
    // The component target makes its own address.
    expect(link.attributes('href')).toBeUndefined()
  })

  it.each([
    ['as', { href: '/reports', as: 'a' }],
    ['no href', {}],
    ['an empty href', { href: '' }],
    ['download', { href: '/reports', download: '' }],
    ['a new tab', { href: '/reports', target: '_blank' }],
    ['another frame', { href: '/reports', target: 'side' }],
  ])('does not ask the resolver with %s', (_name, props) => {
    const resolveLink = vi.fn<GhostLinkResolver>(() => ({ as: Marked }))
    const link = show(props, resolveLink)
    expect(resolveLink).not.toHaveBeenCalled()
    expect(link.element.outerHTML).toBe(show(props).element.outerHTML)
  })

  it('keeps the anchor when the resolver returns nothing', () => {
    const props = { href: 'https://example.com', rel: 'help' }
    expect(show(props, () => undefined).element.outerHTML).toBe(
      show(props).element.outerHTML,
    )
  })

  it('gives a returned new tab a safe rel and no hint', () => {
    const link = show({ href: '/reports' }, (href) => ({
      as: 'a',
      href: `/app${href}`,
      target: '_blank',
    }))
    expect(link.attributes()).toMatchObject({
      href: '/app/reports',
      target: '_blank',
      rel: 'noopener noreferrer',
    })
    expect(link.text()).toBe('Reports')
  })

  it('follows a changed address and resolver', async () => {
    const props = ref<Record<string, unknown>>({})
    const resolveLink = ref<GhostLinkResolver>()
    const wrapper = mount(() => trail(parts, props.value, resolveLink.value))
    const link = () => wrapper.get('[data-part="link"]').attributes()

    resolveLink.value = (href) => ({ as: Marked, to: href })
    await nextTick()
    expect(link()).not.toHaveProperty('to')
    props.value = { href: '/reports' }
    await nextTick()
    expect(link()['to']).toBe('/reports')
    props.value = { href: '/teams', title: 'Teams' }
    await nextTick()
    expect(link()).toMatchObject({ to: '/teams', title: 'Teams' })
  })

  it('never marks an ancestor as the current page', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/:path(.*)*', component: { render: () => null } }],
    })
    await router.push('/reports?id=q3')
    const toRouter: GhostLinkResolver = (href) => ({ as: RouterLink, to: href })
    const at = (link: Record<string, unknown>) =>
      mount(() => trail(parts, { href: '/reports', ...link }, toRouter), {
        global: { plugins: [router] },
      }).get('[data-part="link"]')

    // The router alone would mark it.
    expect(
      mount(() => h(RouterLink, { to: '/reports' }), {
        global: { plugins: [router] },
      }).attributes('aria-current'),
    ).toBe('page')
    expect(at({}).attributes('href')).toBe('/reports')
    expect(at({}).attributes('aria-current')).toBeUndefined()
    expect(at({ 'aria-current': 'true' }).attributes('aria-current')).toBe(
      'true',
    )
  })

  it('renders the resolved link on the server', async () => {
    const html = await renderToString(
      createSSRApp({
        render: () =>
          trail(parts, { href: '/reports' }, (href) => ({
            as: Marked,
            to: href,
          })),
      }),
    )
    expect(html).toContain('to="/reports"')
  })

  describe('the list of hidden pages', () => {
    async function open(link: Record<string, unknown> = {}) {
      const wrapper = mount(
        () =>
          h(parts.GhostBreadcrumb as Component, null, () =>
            h(parts.GhostBreadcrumbEllipsis as Component, null, () => [
              h('p', 'Hidden pages'),
              h(
                parts.GhostBreadcrumbLink as Component,
                {
                  href: '#reports',
                  onClick: (event: Event) => {
                    event.preventDefault()
                  },
                  ...link,
                },
                () => 'Reports',
              ),
            ]),
          ),
        { attachTo: document.body },
      )
      const trigger = wrapper.get<HTMLElement>('button')
      trigger.element.focus()
      await trigger.trigger('click')
      await flushPromises()
      const click = async (selector: string, init: MouseEventInit = {}) => {
        document.querySelector(selector)?.dispatchEvent(
          new MouseEvent('click', {
            bubbles: true,
            cancelable: true,
            ...init,
          }),
        )
        await flushPromises()
        return trigger.attributes('aria-expanded')
      }
      expect(trigger.attributes('aria-expanded')).toBe('true')
      return { click, trigger }
    }

    it('closes after a followed link and returns focus', async () => {
      const { click, trigger } = await open()
      expect(await click('[data-part="link"]')).toBe('false')
      expect(document.activeElement).toBe(trigger.element)
    })

    it('stays open for a modified click, a new tab and other content', async () => {
      const first = await open()
      expect(await first.click('p')).toBe('true')
      expect(await first.click('[data-part="link"]', { ctrlKey: true })).toBe(
        'true',
      )
      document.body.innerHTML = ''
      const second = await open({ target: '_blank' })
      expect(await second.click('[data-part="link"]')).toBe('true')
    })
  })
})
