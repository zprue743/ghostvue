import { flushPromises, mount } from '@vue/test-utils'
import { createSSRApp, defineComponent, h, nextTick, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { expect, it, vi } from 'vitest'

import type { GhostSubmenuProps } from './ghost-submenu'
import GhostDropdownMenu from './GhostDropdownMenu.vue'
import GhostDropdownMenuContent from './GhostDropdownMenuContent.vue'
import GhostDropdownMenuItem from './GhostDropdownMenuItem.vue'
import GhostDropdownMenuTrigger from './GhostDropdownMenuTrigger.vue'
import GhostSubmenu from './GhostSubmenu.vue'
import GhostSubmenuContent from './GhostSubmenuContent.vue'
import GhostSubmenuTrigger from './GhostSubmenuTrigger.vue'

function submenu(
  label: string,
  props?: GhostSubmenuProps & { 'onUpdate:open'?: (open: boolean) => void },
) {
  return h(GhostSubmenu, props, () => [
    h(GhostSubmenuTrigger, { 'data-testid': label }, () => label),
    h(GhostSubmenuContent, {}, () =>
      h(GhostDropdownMenuItem, {}, () => `${label} action`),
    ),
  ])
}

function dropdown(children: () => ReturnType<typeof submenu>[]) {
  return defineComponent({
    setup() {
      return () =>
        h(GhostDropdownMenu, { defaultOpen: true }, () => [
          h(GhostDropdownMenuTrigger, {}, () => 'File actions'),
          h(GhostDropdownMenuContent, { portal: false }, children),
        ])
    },
  })
}

it('keeps the visible controlled child when its owner refuses a switch', async () => {
  const close = vi.fn()
  const first = ref(true)
  const fixture = dropdown(() => [
    submenu('First', { open: first.value, 'onUpdate:open': close }),
    submenu('Second'),
  ])
  const wrapper = mount(fixture, { attachTo: document.body })
  try {
    const incumbent = wrapper.get('[data-testid="First"]')
    const sibling = wrapper.get('[data-testid="Second"]')
    expect(incumbent.attributes('aria-expanded')).toBe('true')
    await sibling.trigger('click')
    await flushPromises()
    expect(close).toHaveBeenCalledExactlyOnceWith(false)
    expect(incumbent.attributes('aria-expanded')).toBe('true')
    expect(sibling.attributes('aria-expanded')).toBe('false')

    first.value = false
    await nextTick()
    await sibling.trigger('click')
    await flushPromises()
    expect(sibling.attributes('aria-expanded')).toBe('true')
    expect(incumbent.attributes('aria-expanded')).toBe('false')
  } finally {
    wrapper.unmount()
  }
})

it('keeps new focus when a deferred controlled open resolves after another interaction', async () => {
  const requested = ref(false)
  const update = vi.fn()
  const fixture = dropdown(() => [
    submenu('Deferred', { open: requested.value, 'onUpdate:open': update }),
    submenu('Second'),
  ])
  const wrapper = mount(fixture, { attachTo: document.body })
  try {
    const first = wrapper.get<HTMLButtonElement>('[data-testid="Deferred"]')
    const second = wrapper.get<HTMLButtonElement>('[data-testid="Second"]')
    first.element.focus()
    await first.trigger('click')
    await flushPromises()
    expect(update).toHaveBeenCalledExactlyOnceWith(true)
    expect(document.activeElement).toBe(first.element)

    second.element.focus()
    await second.trigger('click')
    await flushPromises()
    requested.value = true
    await flushPromises()
    expect(first.attributes('aria-expanded')).toBe('false')
    expect(second.attributes('aria-expanded')).toBe('true')
    expect(document.activeElement?.textContent).toBe('Second action')
  } finally {
    wrapper.unmount()
  }
})

it('hydrates the same labelled inline child when multiple children initially request open', async () => {
  const fixture = dropdown(() => [
    submenu('First', { defaultOpen: true }),
    submenu('Second', { defaultOpen: true }),
  ])
  const host = document.createElement('div')
  host.innerHTML = await renderToString(createSSRApp(fixture))
  const first = host.querySelector('[data-testid="First"]')
  const second = host.querySelector('[data-testid="Second"]')
  const id = first?.getAttribute('aria-controls')
  expect(id).toBeTruthy()
  expect(
    host.querySelector(`[id="${id ?? ''}"]`)?.getAttribute('aria-labelledby'),
  ).toBe(first?.id)
  expect(second?.getAttribute('aria-expanded')).toBe('false')

  document.body.append(host)
  const app = createSSRApp(fixture)
  const onWarn = vi.fn()
  app.config.warnHandler = onWarn
  app.mount(host)
  try {
    await flushPromises()
    expect(onWarn).not.toHaveBeenCalled()
    expect(host.querySelector('[data-testid="First"]')).toBe(first)
    expect(host.querySelector(`[id="${id ?? ''}"]`)).not.toBeNull()
  } finally {
    app.unmount()
    host.remove()
  }
})

it('requests a sibling close for a programmatic open without moving focus', async () => {
  const first = ref(true)
  const second = ref(false)
  const close = vi.fn()
  const fixture = dropdown(() => [
    submenu('First', { open: first.value, 'onUpdate:open': close }),
    submenu('Second', { open: second.value }),
  ])
  const wrapper = mount(fixture, { attachTo: document.body })
  try {
    await flushPromises()
    const firstTrigger = wrapper.get<HTMLButtonElement>('[data-testid="First"]')
    const secondTrigger = wrapper.get('[data-testid="Second"]')
    firstTrigger.element.focus()
    second.value = true
    await flushPromises()
    expect(close).toHaveBeenCalledExactlyOnceWith(false)
    expect(firstTrigger.attributes('aria-expanded')).toBe('true')
    expect(secondTrigger.attributes('aria-expanded')).toBe('false')

    first.value = false
    await flushPromises()
    expect(secondTrigger.attributes('aria-expanded')).toBe('true')
    expect(document.activeElement).toBe(firstTrigger.element)
  } finally {
    wrapper.unmount()
  }
})

it('cancels hover entry when keyboard navigation leaves a closed trigger', async () => {
  const wrapper = mount(
    dropdown(() => [submenu('First'), submenu('Second')]),
    {
      attachTo: document.body,
    },
  )
  try {
    await flushPromises()
    const first = wrapper.get<HTMLButtonElement>('[data-testid="First"]')
    const second = wrapper.get<HTMLButtonElement>('[data-testid="Second"]')
    first.element.focus()
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    first.element.dispatchEvent(
      new PointerEvent('pointerenter', { pointerType: 'mouse' }),
    )
    await first.trigger('keydown', { key: 'ArrowDown' })

    expect(document.activeElement).toBe(second.element)
    await vi.advanceTimersByTimeAsync(100)
    expect(first.attributes('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(second.element)
  } finally {
    vi.useRealTimers()
    wrapper.unmount()
  }
})

it('moves focus on press when hover has already positioned the child', async () => {
  const wrapper = mount(
    dropdown(() => [submenu('First')]),
    {
      attachTo: document.body,
    },
  )
  try {
    await flushPromises()
    const trigger = wrapper.get<HTMLButtonElement>('[data-testid="First"]')
    trigger.element.focus()
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    trigger.element.dispatchEvent(
      new PointerEvent('pointerenter', { pointerType: 'mouse' }),
    )
    await vi.advanceTimersByTimeAsync(100)
    vi.useRealTimers()
    const child = wrapper.get('[data-part="sub-content"]')
    await vi.waitFor(() => {
      expect(child.attributes('data-placement')).toBeTruthy()
    })
    expect(document.activeElement).toBe(trigger.element)

    await trigger.trigger('click')
    await flushPromises()
    expect(document.activeElement).toBe(child.get('[role="menuitem"]').element)
  } finally {
    vi.useRealTimers()
    wrapper.unmount()
  }
})

it.each([
  ['Alt', { altKey: true }],
  ['Control', { ctrlKey: true }],
  ['Meta', { metaKey: true }],
])('leaves %s with a horizontal arrow to the browser', async (_, modifier) => {
  const wrapper = mount(
    dropdown(() => [submenu('Export')]),
    { attachTo: document.body },
  )
  const press = (target: Element, key: string) => {
    const event = new KeyboardEvent('keydown', {
      key,
      bubbles: true,
      cancelable: true,
      ...modifier,
    })
    target.dispatchEvent(event)
    return event
  }
  try {
    const trigger = wrapper.get('[data-testid="Export"]')
    expect(press(trigger.element, 'ArrowRight').defaultPrevented).toBe(false)
    await flushPromises()
    expect(trigger.attributes('aria-expanded')).toBe('false')

    await trigger.trigger('click')
    await flushPromises()
    const child = wrapper.get('[data-part="sub-content"] [role="menuitem"]')
    expect(press(child.element, 'ArrowLeft').defaultPrevented).toBe(false)
    await flushPromises()
    expect(trigger.attributes('aria-expanded')).toBe('true')
  } finally {
    wrapper.unmount()
  }
})
