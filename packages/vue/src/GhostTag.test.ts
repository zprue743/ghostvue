import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp, defineComponent, h, nextTick, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'

import type { GhostTagExposed } from './ghost-tag'
import GhostTag from './GhostTag.vue'
import GhostTagGroup from './GhostTagGroup.vue'

afterEach(() => {
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

/** A keyed list of removable tags; `static-*` ids have no button. */
function mountGroup(initial: string[], onRemove?: (id: string) => void) {
  const ids = ref(initial)
  const wrapper = mount(
    defineComponent({
      setup: () => () =>
        h(GhostTagGroup, { 'aria-label': 'Filters' }, () =>
          ids.value.map((id) =>
            h(
              GhostTag,
              {
                key: id,
                'data-id': id,
                removable: !id.startsWith('static'),
                onRemove: () => {
                  if (onRemove) onRemove(id)
                  else ids.value = ids.value.filter((other) => other !== id)
                },
              },
              () => id,
            ),
          ),
        ),
    }),
    { attachTo: document.body },
  )
  const button = (id: string) =>
    wrapper.get<HTMLButtonElement>(`[data-id="${id}"] button`)
  const focused = () =>
    document.activeElement?.closest('[data-id]')?.getAttribute('data-id') ??
    document.activeElement?.tagName
  return { ids, wrapper, button, focused }
}

describe('GhostTag', () => {
  it('renders a static tag without a button', () => {
    const wrapper = mount(GhostTag, {
      props: { disabled: true },
      attrs: { id: 'status', class: 'mine' },
      slots: { default: 'Status: Open' },
    })
    expect(wrapper.find('span.ghost-tag').exists()).toBe(true)
    expect(wrapper.text()).toBe('Status: Open')
    expect(wrapper.attributes()).toMatchObject({
      id: 'status',
      class: 'ghost-tag mine',
      'data-part': 'root',
    })
    expect(wrapper.find('button').exists()).toBe(false)
    // `disabled` describes the button, so it has no effect here.
    expect(wrapper.attributes('data-disabled')).toBeUndefined()
  })

  it('names the button with "Remove" and the label element', () => {
    const wrapper = mount(GhostTag, {
      props: { removable: true },
      slots: { default: 'Status: Open' },
    })
    const button = wrapper.get('button')
    const label = wrapper.get('[data-part="label"]')
    expect(button.attributes('type')).toBe('button')
    expect(button.attributes('aria-label')).toBe('Remove')
    expect(button.attributes('aria-labelledby')).toBe(
      `${button.attributes('id') ?? ''} ${label.attributes('id') ?? ''}`,
    )
    expect(button.element.childElementCount).toBe(0)
  })

  it('replaces the whole name with messages.removeLabel, unless it is blank', async () => {
    const wrapper = mount(GhostTag, {
      props: {
        removable: true,
        messages: { removeLabel: 'Take Ana off the list' },
      },
      slots: { default: 'Ana' },
    })
    const button = wrapper.get('button')
    expect(button.attributes('aria-label')).toBe('Take Ana off the list')
    expect(button.attributes('aria-labelledby')).toBeUndefined()

    await wrapper.setProps({ messages: { removeLabel: ' ' } })
    expect(button.attributes('aria-label')).toBe('Remove')
    expect(button.attributes('aria-labelledby')).toBeDefined()
  })

  it('emits once per activation and never hides itself', async () => {
    const wrapper = mount(GhostTag, {
      props: { removable: true },
      slots: { default: 'Ana' },
    })
    const button = wrapper.get('button')
    await button.trigger('click')
    await button.trigger('keydown', { key: 'Delete' })
    await button.trigger('keydown', { key: 'Backspace' })
    expect(wrapper.emitted('remove')).toEqual([[], [], []])
    expect(wrapper.text()).toBe('Ana')
  })

  it.each(['Enter', 'Delete', 'Backspace'])(
    'ignores a repeated %s and leaves shortcuts alone',
    (key) => {
      const wrapper = mount(GhostTag, { props: { removable: true } })
      const button = wrapper.get('button').element
      const press = (init: KeyboardEventInit) => {
        const event = new KeyboardEvent('keydown', {
          key,
          bubbles: true,
          cancelable: true,
          ...init,
        })
        button.dispatchEvent(event)
        return event.defaultPrevented
      }
      expect(press({ repeat: true })).toBe(true)
      expect(press({ ctrlKey: true })).toBe(false)
      expect(wrapper.emitted('remove')).toBeUndefined()
    },
  )

  it('keeps a disabled button focusable and inert', async () => {
    const wrapper = mount(GhostTag, {
      props: { removable: true, disabled: true },
      attachTo: document.body,
    })
    const button = wrapper.get('button')
    expect(button.attributes('aria-disabled')).toBe('true')
    expect(button.attributes('disabled')).toBeUndefined()
    expect(wrapper.attributes('data-disabled')).toBe('')
    await button.trigger('click')
    await button.trigger('keydown', { key: 'Delete' })
    expect(wrapper.emitted('remove')).toBeUndefined()

    ;(wrapper.vm as unknown as GhostTagExposed).focus()
    expect(document.activeElement).toBe(button.element)
    wrapper.unmount()
  })

  it('hides the removeIcon slot from assistive technology', () => {
    const wrapper = mount(GhostTag, {
      props: { removable: true },
      slots: { removeIcon: '<svg />' },
    })
    expect(
      wrapper.get('button > [data-part="remove-icon"]').attributes(),
    ).toMatchObject({ 'aria-hidden': 'true' })
  })
})

describe('GhostTagGroup', () => {
  it('renders a named list of list items', () => {
    const { wrapper } = mountGroup(['a', 'static'])
    const list = wrapper.get('ul')
    expect(list.attributes()).toMatchObject({
      role: 'list',
      'aria-label': 'Filters',
      tabindex: '-1',
    })
    expect(list.findAll(':scope > li')).toHaveLength(2)
  })

  it('warns once on mount when it has no name', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    mount(GhostTagGroup)
    expect(warn).toHaveBeenCalledOnce()
    expect(warn.mock.calls[0]?.[0]).toContain('GHOST190')

    warn.mockClear()
    mount(GhostTagGroup, { attrs: { 'aria-labelledby': 'heading' } })
    expect(warn).not.toHaveBeenCalled()
  })

  it.each([
    ['the tag that takes its place', ['a', 'b', 'c'], 'b', 'c'],
    ['the previous tag after the last one', ['a', 'b', 'c'], 'c', 'b'],
    ['past a static tag', ['a', 'b', 'static', 'c'], 'b', 'c'],
    ['back over a static tag', ['a', 'static', 'b'], 'b', 'a'],
    ['the group when only static tags stay', ['static', 'a'], 'a', 'UL'],
    ['the group after the only tag', ['a'], 'a', 'UL'],
  ])('moves focus to %s', async (_, initial, removed, expected) => {
    const { button, focused } = mountGroup(initial)
    button(removed).element.focus()
    await button(removed).trigger('click')
    await nextTick()
    expect(focused()).toBe(expected)
  })

  it('follows positions when the same update removes, adds and moves tags', async () => {
    const { ids, button, focused } = mountGroup(['a', 'b', 'c', 'd'])
    button('b').element.focus()
    ids.value = ['c', 'd']
    await nextTick()
    await nextTick()
    expect(focused()).toBe('c')

    // A replacement in the same place comes before the tags that were there.
    ids.value = ['x', 'd']
    await nextTick()
    await nextTick()
    expect(focused()).toBe('x')
  })

  it('recovers when the removal arrives later, but not once focus has moved on', async () => {
    const removed: string[] = []
    const { ids, button, focused } = mountGroup(['a', 'b', 'c'], (id) => {
      removed.push(id)
    })
    button('b').element.focus()
    await button('b').trigger('click')
    expect(removed).toEqual(['b'])
    expect(focused()).toBe('b')
    ids.value = ['a', 'c']
    await nextTick()
    await nextTick()
    expect(focused()).toBe('c')

    button('a').element.focus()
    ids.value = ['a']
    await nextTick()
    await nextTick()
    expect(focused()).toBe('a')
  })

  it('does nothing when the whole group goes away', async () => {
    const { wrapper, button } = mountGroup(['a', 'b'])
    button('a').element.focus()
    wrapper.unmount()
    await nextTick()
    expect(document.activeElement).toBe(document.body)
  })

  it.each([
    ['c', 'a', 'b'],
    ['b', 'c', 'a'],
    ['c', 'b', 'a'],
  ])('keeps focus in its tag after a reorder to %s %s %s', async (...order) => {
    const { ids, button, focused } = mountGroup(['a', 'b', 'c'])
    for (const id of ['a', 'b', 'c']) {
      ids.value = ['a', 'b', 'c']
      await nextTick()
      button(id).element.focus()
      ids.value = order
      await nextTick()
      expect(focused()).toBe(id)
    }
  })

  it('keeps focus when a component inside the group reorders the tags', async () => {
    const ids = ref(['a', 'b', 'c'])
    // Only this component updates; the group around it does not.
    const FilterList = defineComponent({
      setup: () => () =>
        ids.value.map((id) =>
          h(GhostTag, { key: id, 'data-id': id, removable: true }, () => id),
        ),
    })
    const wrapper = mount(
      () => h(GhostTagGroup, { 'aria-label': 'Filters' }, () => h(FilterList)),
      { attachTo: document.body },
    )
    const button = wrapper.get<HTMLButtonElement>('[data-id="a"] button')
    button.element.focus()
    ids.value = ['c', 'b', 'a']
    await nextTick()
    expect(document.activeElement).toBe(button.element)

    // Focus that was taken away on purpose does not come back, not even when the
    // tags move in the same turn.
    button.element.blur()
    ids.value = ['a', 'b', 'c']
    await nextTick()
    expect(document.activeElement).toBe(document.body)
  })

  it('renders list items with stable names on the server and hydrates', async () => {
    const app = defineComponent({
      setup: () => () =>
        h(GhostTagGroup, { 'aria-label': 'Filters' }, () => [
          h(GhostTag, { removable: true }, () => 'Open'),
          h(GhostTag, null, () => 'Fixed'),
        ]),
    })
    const html = await renderToString(createSSRApp(app))
    expect(html).toContain('<li class="ghost-tag"')
    const container = document.createElement('div')
    container.innerHTML = html
    document.body.append(container)
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    createSSRApp(app).mount(container)
    expect(error).not.toHaveBeenCalled()
    expect(warn).not.toHaveBeenCalled()
    const ids = container
      .querySelector('button')
      ?.getAttribute('aria-labelledby')
    expect(
      ids?.split(' ').every((id) => document.getElementById(id) !== null),
    ).toBe(true)
  })
})
