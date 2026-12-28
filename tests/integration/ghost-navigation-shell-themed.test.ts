import { flushPromises, mount } from '@vue/test-utils'
import { defineComponent, h, ref } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  GhostButton,
  GhostNavigationShell,
  GhostNavigationShellContent,
  GhostNavigationShellPanel,
  GhostNavigationShellTrigger,
  type GhostNavigationShellContentExposed,
  type GhostNavigationShellExposed,
  type GhostNavigationShellPanelExposed,
  type GhostNavigationShellTriggerExposed,
} from '../../packages/themes/src/index'

let wide = false
const queries: string[] = []

beforeEach(() => {
  wide = false
  queries.length = 0
  vi.stubGlobal('matchMedia', (query: string) => {
    queries.push(query)
    return {
      matches: query !== 'print' && wide,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

function mountShell(shellProps: Record<string, unknown> = {}) {
  const refs = {
    shell: ref<GhostNavigationShellExposed | null>(null),
    panel: ref<GhostNavigationShellPanelExposed | null>(null),
    trigger: ref<GhostNavigationShellTriggerExposed | null>(null),
    content: ref<GhostNavigationShellContentExposed | null>(null),
  }
  const wrapper = mount(
    defineComponent({
      setup: () => () =>
        h(
          GhostNavigationShell,
          { ref: refs.shell, class: 'app', ...shellProps },
          () => [
            h(
              GhostNavigationShellPanel,
              {
                ref: refs.panel,
                label: 'Shop',
                closeLabel: 'Close menu',
                class: 'app-nav',
              },
              {
                default: ({ layout }: { layout: string }) =>
                  h('a', { href: '#orders' }, `Orders ${layout}`),
              },
            ),
            h(
              GhostNavigationShellContent,
              { ref: refs.content, as: 'main' },
              () =>
                h(
                  GhostNavigationShellTrigger,
                  { ref: refs.trigger, as: GhostButton },
                  () => 'Menu',
                ),
            ),
          ],
        ),
    }),
    { attachTo: document.body },
  )
  return { wrapper, refs }
}

describe('themed GhostNavigationShell', () => {
  it('forwards props, events, slots and exposed members of every part', async () => {
    const updates: boolean[] = []
    const { wrapper, refs } = mountShell({
      breakpoint: '900px',
      'onUpdate:open': (next: boolean) => updates.push(next),
    })
    await flushPromises()

    const root = wrapper.get<HTMLElement>('.ghost-navigation-shell')
    expect(root.classes()).toContain('app')
    expect(root.attributes('data-breakpoint')).toBe('custom')
    expect(queries).toContain('(min-width: 900px)')
    expect(wrapper.get('.ghost-themed-scope').element).toContain(root.element)
    expect(refs.shell.value?.element).toBe(root.element)
    expect(refs.content.value?.element?.tagName).toBe('MAIN')
    expect(refs.panel.value?.element).toBeNull()

    const trigger = refs.trigger.value?.element
    expect(trigger?.classList.contains('ghost-button')).toBe(true)
    trigger?.click()
    await flushPromises()
    expect(updates).toEqual([true])

    // The portal is outside the themed scope, so each part carries the mark.
    const drawer = document.querySelector('[role="dialog"]')
    expect(drawer?.getAttribute('aria-label')).toBe('Shop')
    for (const part of [
      drawer,
      document.querySelector('.ghost-navigation-shell-overlay'),
      document.querySelector('.ghost-navigation-shell-close'),
      document.querySelector('.ghost-navigation-shell-panel'),
    ]) {
      expect(part?.hasAttribute('data-themed')).toBe(true)
      expect(part?.closest('.ghost-themed-scope')).toBeNull()
    }
    expect(
      document.querySelector('.ghost-navigation-shell-close')?.textContent,
    ).toBe('Close menu')
    const nav = refs.panel.value?.element
    expect([...(nav?.classList ?? [])].sort()).toEqual([
      'app-nav',
      'ghost-navigation-shell-panel',
    ])
    expect(nav?.textContent).toBe('Orders narrow')

    nav?.querySelector('a')?.click()
    await flushPromises()
    expect(updates).toEqual([true, false])
    wrapper.unmount()
  })

  it('keeps an omitted open uncontrolled and passes closeOnNavigate on', async () => {
    const { wrapper, refs } = mountShell({ closeOnNavigate: false })
    await flushPromises()
    refs.trigger.value?.element?.click()
    await flushPromises()
    refs.panel.value?.element?.querySelector('a')?.click()
    await flushPromises()
    expect(document.querySelector('[role="dialog"]')).not.toBeNull()
    wrapper.unmount()
  })

  it('renders the rail inside the themed scope', async () => {
    wide = true
    const { wrapper, refs } = mountShell()
    await flushPromises()
    expect(wrapper.get('nav').text()).toBe('Orders wide')
    expect(refs.panel.value?.element?.closest('.ghost-themed-scope')).not.toBe(
      null,
    )
    expect(refs.trigger.value?.element).toBeNull()
    wrapper.unmount()
  })
})

describe('themed GhostNavigationShellPanel closeAs', () => {
  it('puts the component on the drawer close button, not on the nav', async () => {
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(GhostNavigationShell, { defaultOpen: true }, () => [
            h(GhostNavigationShellPanel, { closeAs: GhostButton }),
          ]),
      }),
      { attachTo: document.body },
    )
    await flushPromises()

    const close = document.querySelector('[data-part="close"]')
    expect(close?.classList).toContain('ghost-button')
    expect(close?.classList).toContain('ghost-navigation-shell-close')
    expect(close?.getAttribute('data-custom')).toBe('')
    expect(document.querySelector('nav')?.hasAttribute('close-as')).toBe(false)
    wrapper.unmount()
  })

  it('leaves the built-in button without data-custom', async () => {
    const { wrapper } = mountShell({ defaultOpen: true })
    await flushPromises()

    const close = document.querySelector('[data-part="close"]')
    expect(close?.tagName).toBe('BUTTON')
    expect(close?.hasAttribute('data-custom')).toBe(false)
    wrapper.unmount()
  })
})
