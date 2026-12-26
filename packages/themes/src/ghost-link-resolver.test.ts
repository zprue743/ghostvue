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
  GhostLink as GhostUnstyledLink,
  type GhostLinkResolver,
} from '@ghostvue/vue'

import { GhostLink } from './index'

/*
 * `resolveLink` of the config provider with the real Vue Router, for the
 * headless link and its themed wrapper (docs/components/link-spec.md, "Provider
 * link resolver").
 */

const layers: [string, Component][] = [
  ['headless', GhostUnstyledLink as Component],
  ['themed', GhostLink as Component],
]

function makeRouter() {
  const Page = defineComponent({ render: () => h('p', 'Page') })
  return createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/:path(.*)*', component: Page }],
  })
}

/** The recipe on the config provider page. */
const toRouter: GhostLinkResolver = (href) =>
  href.startsWith('/') && !href.startsWith('//')
    ? { as: RouterLink, to: href }
    : undefined

function show(
  Link: Component,
  attrs: Record<string, unknown>,
  resolveLink: GhostLinkResolver = toRouter,
) {
  const router = makeRouter()
  const push = vi.spyOn(router, 'push')
  const resolver = vi.fn(resolveLink)
  const current = ref(attrs)
  const wrapper = mount(
    defineComponent({
      setup: () => () =>
        h(GhostConfigProvider, { resolveLink: resolver }, () =>
          h(Link, current.value, () => 'Settings'),
        ),
    }),
    { global: { plugins: [router] }, attachTo: document.body },
  )
  return {
    wrapper,
    resolver,
    push,
    link: () => wrapper.get('a'),
    update: async (next: Record<string, unknown>) => {
      current.value = next
      await nextTick()
    },
  }
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe.each(layers)('resolveLink, %s', (_layer, Link) => {
  it('sends an internal link through the router', async () => {
    const onClick = vi.fn()
    const { link, push, wrapper } = show(Link, {
      href: '/settings',
      class: 'mine',
      onClick,
    })
    expect(link().attributes('href')).toBe('/settings')
    expect(link().classes()).toEqual(
      expect.arrayContaining(['ghost-link', 'mine']),
    )
    await link().trigger('click')
    await flushPromises()
    expect(push).toHaveBeenCalledTimes(1)
    expect(onClick).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it.each([
    ['as="a"', { as: 'a', href: '/settings' }],
    ['a component', { as: RouterLink, to: '/settings', href: '/other' }],
    ['disabled', { href: '/settings', disabled: true }],
    ['external', { href: '/settings', external: true }],
    ['a download', { href: '/file.csv', download: '' }],
    ['a named download', { href: '/file.csv', download: 'report.csv' }],
    ['a new tab', { href: '/settings', target: '_blank' }],
    ['a frame', { href: '/settings', target: 'preview' }],
    ['an empty href', { href: '' }],
    ['no href', {}],
  ])('never asks the resolver for %s', (_name, attrs) => {
    const { resolver, wrapper } = show(Link, attrs)
    expect(resolver).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it.each([
    ['unset attributes', { target: undefined, download: undefined }],
    ['download off', { download: false }],
    ['the same tab', { target: '_self' }],
  ])('still resolves a link with %s', (_name, attrs) => {
    const { resolver, wrapper } = show(Link, { href: '/settings', ...attrs })
    expect(resolver).toHaveBeenCalledWith('/settings')
    wrapper.unmount()
  })

  it('keeps the plain anchor when the resolver declines', async () => {
    const { link, push, resolver, wrapper } = show(Link, {
      href: 'https://example.com/',
      onClick: (event: Event) => {
        event.preventDefault()
      },
    })
    expect(resolver).toHaveBeenCalledWith('https://example.com/')
    expect(link().attributes('href')).toBe('https://example.com/')
    await link().trigger('click')
    expect(push).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('lets a resolver only rewrite the address', () => {
    const { link, wrapper } = show(
      Link,
      { href: '/settings', title: undefined, rel: 'next' },
      (href) => ({ as: 'a', href: `/en${href}`, title: 'From app', rel: 'up' }),
    )
    expect(link().attributes()).toMatchObject({
      href: '/en/settings',
      title: 'From app',
      rel: 'next',
    })
    wrapper.unmount()
  })

  it('merges class, style and listeners, and own attributes win', async () => {
    const calls: string[] = []
    const { link, wrapper } = show(
      Link,
      {
        href: '#own',
        title: 'Own',
        class: 'own',
        style: 'color: red',
        onClick: () => calls.push('own'),
      },
      () => ({
        as: 'a',
        title: 'Returned',
        class: 'returned',
        style: 'margin: 0px',
        onClick: () => calls.push('returned'),
      }),
    )
    expect(link().attributes('href')).toBe('#own')
    expect(link().attributes('title')).toBe('Own')
    expect(link().classes()).toEqual(
      expect.arrayContaining(['own', 'returned']),
    )
    expect(link().attributes('style')).toContain('color: red')
    expect(link().attributes('style')).toContain('margin: 0px')
    await link().trigger('click')
    expect(calls).toEqual(['returned', 'own'])
    wrapper.unmount()
  })

  it('keeps new-tab safety for a target the resolver returns', () => {
    const { link, wrapper } = show(Link, { href: '/help' }, (href) => ({
      as: 'a',
      href,
      target: '_blank',
    }))
    expect(link().attributes('rel')).toBe('noopener noreferrer')
    expect(link().text()).toContain('(Opens in new tab)')
    wrapper.unmount()
  })

  it('returns to a native anchor without href when it is disabled', async () => {
    const { link, update, wrapper } = show(Link, { href: '/settings' })
    await update({ href: '/settings', disabled: true })
    expect(link().attributes('href')).toBeUndefined()
    expect(link().attributes('aria-disabled')).toBe('true')
    await update({ href: '/profile' })
    expect(link().attributes('href')).toBe('/profile')
    wrapper.unmount()
  })

  it('hydrates a routed link without a mismatch', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    async function createApp() {
      const app = createSSRApp({
        render: () =>
          h(GhostConfigProvider, { resolveLink: toRouter }, () =>
            h(Link, { href: '/settings' }, () => 'Settings'),
          ),
      })
      const router = makeRouter()
      app.use(router)
      await router.push('/')
      return app
    }
    const host = document.createElement('div')
    host.innerHTML = await renderToString(await createApp())
    document.body.append(host)
    expect(host.innerHTML).toContain('href="/settings"')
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
