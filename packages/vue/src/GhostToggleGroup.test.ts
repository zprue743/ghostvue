import { flushPromises, mount } from '@vue/test-utils'
import { createSSRApp, defineComponent, h, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { GhostToggleGroupExposed } from './ghost-toggle-group'
import GhostToggleGroup from './GhostToggleGroup.vue'
import GhostToggleGroupItem from './GhostToggleGroupItem.vue'

const attached: ReturnType<typeof mount>[] = []

afterEach(() => {
  for (const wrapper of attached) {
    wrapper.unmount()
  }
  attached.length = 0
})

function mountGroup(
  options: {
    type?: 'single' | 'multiple'
    modelValue?: string | string[]
    defaultValue?: string | string[]
    orientation?: 'horizontal' | 'vertical'
    dir?: 'ltr' | 'rtl'
    disabled?: boolean
    middleDisabled?: boolean
    onUpdate?: (value: string | string[] | undefined) => void
  } = {},
) {
  const updates: (string | string[] | undefined)[] = []
  const wrapper = mount(
    defineComponent({
      setup() {
        const model = ref<string | string[] | undefined>(options.modelValue)
        return () =>
          h(
            GhostToggleGroup,
            {
              ...(options.type ? { type: options.type } : {}),
              modelValue:
                options.modelValue !== undefined ? model.value : undefined,
              ...(options.defaultValue !== undefined
                ? { defaultValue: options.defaultValue }
                : {}),
              ...(options.orientation
                ? { orientation: options.orientation }
                : {}),
              ...(options.dir ? { dir: options.dir } : {}),
              ...(options.disabled ? { disabled: options.disabled } : {}),
              'aria-label': 'Test group',
              'onUpdate:modelValue': (value: string | string[] | undefined) => {
                updates.push(value)
                model.value = value
                options.onUpdate?.(value)
              },
            },
            {
              default: () => [
                h(GhostToggleGroupItem, { value: 'one' }, () => 'One'),
                h(
                  GhostToggleGroupItem,
                  { value: 'two', disabled: options.middleDisabled ?? false },
                  () => 'Two',
                ),
                h(GhostToggleGroupItem, { value: 'three' }, () => 'Three'),
              ],
            },
          )
      },
    }),
    { attachTo: document.body },
  )
  attached.push(wrapper)
  return { wrapper, updates }
}

function items(wrapper: ReturnType<typeof mount>) {
  return wrapper.findAll('.ghost-toggle-group-item')
}

function focusItem(wrapper: ReturnType<typeof mount>, index: number): void {
  const item = items(wrapper)[index]
  if (item) {
    ;(item.element as HTMLElement).focus()
  }
}

function key(target: EventTarget, keyName: string): KeyboardEvent {
  const event = new KeyboardEvent('keydown', {
    key: keyName,
    bubbles: true,
    cancelable: true,
  })
  target.dispatchEvent(event)
  return event
}

describe('GhostToggleGroup', () => {
  it('starts with no pressed item in uncontrolled single mode', async () => {
    const { wrapper } = mountGroup()
    await flushPromises()
    for (const item of items(wrapper)) {
      expect(item.attributes('aria-pressed')).toBe('false')
    }
  })

  it('selects defaultValue in single mode', async () => {
    const { wrapper } = mountGroup({ defaultValue: 'two' })
    await flushPromises()
    expect(items(wrapper)[1]?.attributes('aria-pressed')).toBe('true')
    expect(items(wrapper)[0]?.attributes('aria-pressed')).toBe('false')
  })

  it('deselects the active item when clicked again in single mode', async () => {
    const { wrapper, updates } = mountGroup({ defaultValue: 'one' })
    await flushPromises()
    await items(wrapper)[0]?.trigger('click')
    expect(updates.at(-1)).toBe(undefined)
    expect(items(wrapper)[0]?.attributes('aria-pressed')).toBe('false')
  })

  it('toggles membership in multiple mode', async () => {
    const { wrapper, updates } = mountGroup({
      type: 'multiple',
      defaultValue: ['one'],
    })
    await flushPromises()
    await items(wrapper)[1]?.trigger('click')
    expect(updates.at(-1)).toEqual(['one', 'two'])
    await items(wrapper)[0]?.trigger('click')
    expect(updates.at(-1)).toEqual(['two'])
  })

  it('uses aria-pressed and data-state on items', async () => {
    const { wrapper } = mountGroup({ defaultValue: 'two' })
    await flushPromises()
    const middle = items(wrapper)[1]
    expect(middle?.attributes('aria-pressed')).toBe('true')
    expect(middle?.attributes('data-state')).toBe('on')
    expect(items(wrapper)[0]?.attributes('data-state')).toBe('off')
  })

  it('skips disabled items during roving focus', async () => {
    const { wrapper } = mountGroup({
      defaultValue: 'one',
      middleDisabled: true,
    })
    await flushPromises()
    const group = wrapper.get('[role="group"]').element
    focusItem(wrapper, 0)
    key(group, 'ArrowRight')
    await flushPromises()
    expect(items(wrapper)[2]?.element).toBe(document.activeElement)
  })

  it('moves horizontally with arrow keys in RTL', async () => {
    const { wrapper } = mountGroup({ defaultValue: 'two', dir: 'rtl' })
    await flushPromises()
    const group = wrapper.get('[role="group"]').element
    focusItem(wrapper, 1)
    key(group, 'ArrowRight')
    await flushPromises()
    expect(items(wrapper)[0]?.element).toBe(document.activeElement)
  })

  it('moves vertically with arrow keys', async () => {
    const { wrapper } = mountGroup({
      defaultValue: 'one',
      orientation: 'vertical',
    })
    await flushPromises()
    const root = wrapper.get('[role="group"]')
    expect(root.attributes('data-orientation')).toBe('vertical')
    // ARIA does not allow aria-orientation on role="group".
    expect(root.attributes('aria-orientation')).toBeUndefined()
    const group = root.element
    focusItem(wrapper, 0)
    key(group, 'ArrowDown')
    await flushPromises()
    expect(items(wrapper)[1]?.element).toBe(document.activeElement)
  })

  it('sets group aria-disabled when disabled', async () => {
    const { wrapper, updates } = mountGroup({
      defaultValue: 'one',
      disabled: true,
    })
    await flushPromises()
    expect(wrapper.get('[role="group"]').attributes('aria-disabled')).toBe(
      'true',
    )
    await items(wrapper)[0]?.trigger('click')
    expect(updates).toHaveLength(0)
  })

  it('places tabindex 0 on the primary pressed tab stop', async () => {
    const { wrapper } = mountGroup({ defaultValue: 'two' })
    await flushPromises()
    expect(items(wrapper)[1]?.attributes('tabindex')).toBe('0')
    expect(items(wrapper)[0]?.attributes('tabindex')).toBe('-1')
  })

  it('does not attach roving listeners during SSR setup', async () => {
    const addListener = vi.spyOn(HTMLElement.prototype, 'addEventListener')
    const app = createSSRApp(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostToggleGroup,
              { 'aria-label': 'SSR' },
              {
                default: () =>
                  h(GhostToggleGroupItem, { value: 'a' }, () => 'A'),
              },
            )
        },
      }),
    )
    await renderToString(app)
    const rovingCalls = addListener.mock.calls.filter(([type]) =>
      ['keydown', 'focusin'].includes(type),
    )
    expect(rovingCalls).toHaveLength(0)
    addListener.mockRestore()
  })

  it('jumps with Home and End keys', async () => {
    const { wrapper } = mountGroup({ defaultValue: 'two' })
    await flushPromises()
    const group = wrapper.get('[role="group"]').element
    focusItem(wrapper, 1)
    key(group, 'Home')
    await flushPromises()
    expect(items(wrapper)[0]?.element).toBe(document.activeElement)
    key(group, 'End')
    await flushPromises()
    expect(items(wrapper)[2]?.element).toBe(document.activeElement)
  })

  it('merges consumer class with the item part class', async () => {
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostToggleGroup,
              { 'aria-label': 'Align' },
              {
                default: () =>
                  h(
                    GhostToggleGroupItem,
                    { value: 'left', class: 'custom-density' },
                    () => 'Left',
                  ),
              },
            )
        },
      }),
      { attachTo: document.body },
    )
    attached.push(wrapper)
    await flushPromises()
    const item = wrapper.get('.ghost-toggle-group-item')
    expect(item.classes()).toContain('custom-density')
    expect(item.classes()).toContain('ghost-toggle-group-item')
  })

  it('does not apply nested group items to the outer tab-stop sync', async () => {
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostToggleGroup,
              { 'aria-label': 'Outer', defaultValue: 'outer' },
              {
                default: () => [
                  h(GhostToggleGroupItem, { value: 'outer' }, () => 'Outer'),
                  h(
                    GhostToggleGroup,
                    { 'aria-label': 'Inner', defaultValue: 'inner' },
                    {
                      default: () =>
                        h(
                          GhostToggleGroupItem,
                          { value: 'inner' },
                          () => 'Inner',
                        ),
                    },
                  ),
                ],
              },
            )
        },
      }),
      { attachTo: document.body },
    )
    attached.push(wrapper)
    await flushPromises()
    const outerRoot = wrapper.get('[aria-label="Outer"]').element
    const innerRoot = wrapper.get('[aria-label="Inner"]').element
    const outerItems = wrapper
      .findAll('.ghost-toggle-group-item')
      .filter(
        (item) => item.element.closest('.ghost-toggle-group') === outerRoot,
      )
    const innerItems = wrapper
      .findAll('.ghost-toggle-group-item')
      .filter(
        (item) => item.element.closest('.ghost-toggle-group') === innerRoot,
      )
    expect(outerItems).toHaveLength(1)
    expect(outerItems[0]?.attributes('tabindex')).toBe('0')
    expect(innerItems).toHaveLength(1)
  })

  it('uses aria-disabled on non-button disabled items', async () => {
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostToggleGroup,
              { 'aria-label': 'Align' },
              {
                default: () =>
                  h(
                    GhostToggleGroupItem,
                    { as: 'span', value: 'left', disabled: true },
                    () => 'Left',
                  ),
              },
            )
        },
      }),
      { attachTo: document.body },
    )
    attached.push(wrapper)
    await flushPromises()
    const item = wrapper.get('.ghost-toggle-group-item')
    expect(item.attributes('aria-disabled')).toBe('true')
    expect(item.attributes('aria-pressed')).toBe('false')
  })

  it('focus() targets the outer stop when a nested group appears first in the DOM', async () => {
    const component = ref<GhostToggleGroupExposed | null>(null)
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostToggleGroup,
              {
                ref: component,
                'aria-label': 'Outer',
                defaultValue: 'outer',
              },
              {
                default: () => [
                  h(
                    GhostToggleGroup,
                    { 'aria-label': 'Inner', defaultValue: 'inner' },
                    {
                      default: () =>
                        h(
                          GhostToggleGroupItem,
                          { value: 'inner' },
                          () => 'Inner',
                        ),
                    },
                  ),
                  h(GhostToggleGroupItem, { value: 'outer' }, () => 'Outer'),
                ],
              },
            )
        },
      }),
      { attachTo: document.body },
    )
    attached.push(wrapper)
    await flushPromises()
    component.value?.focus()
    expect(document.activeElement?.textContent).toBe('Outer')
  })

  it('exposes focus() on the group root', async () => {
    const component = ref<GhostToggleGroupExposed | null>(null)
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostToggleGroup,
              { ref: component, 'aria-label': 'Test', defaultValue: 'two' },
              {
                default: () => [
                  h(GhostToggleGroupItem, { value: 'one' }, () => 'One'),
                  h(GhostToggleGroupItem, { value: 'two' }, () => 'Two'),
                ],
              },
            )
        },
      }),
      { attachTo: document.body },
    )
    attached.push(wrapper)
    await flushPromises()
    component.value?.focus()
    expect(document.activeElement?.textContent).toBe('Two')
  })

  it('resets tab stop on focusout to the selected item', async () => {
    const { wrapper } = mountGroup({ defaultValue: 'one' })
    await flushPromises()
    const group = wrapper.get('[role="group"]').element
    focusItem(wrapper, 2)
    await flushPromises()
    group.dispatchEvent(
      new FocusEvent('focusout', {
        relatedTarget: document.body,
        bubbles: true,
      }),
    )
    await flushPromises()
    expect(items(wrapper)[0]?.attributes('tabindex')).toBe('0')
  })

  it('keeps the primary stop after focus leaves and the group DOM changes', async () => {
    const { wrapper } = mountGroup({ defaultValue: 'one' })
    const outside = document.createElement('button')
    document.body.append(outside)
    try {
      await flushPromises()
      const group = wrapper.get('[role="group"]').element
      focusItem(wrapper, 0)
      key(group, 'End')
      expect(items(wrapper)[2]?.element).toBe(document.activeElement)

      outside.focus()
      await flushPromises()
      expect(items(wrapper)[0]?.attributes('tabindex')).toBe('0')

      // An observed attribute change inside the group must not restore the
      // last focused item as the stop once focus has left.
      items(wrapper)[1]?.element.setAttribute('style', 'color: red')
      await flushPromises()
      expect(items(wrapper)[0]?.attributes('tabindex')).toBe('0')
      expect(items(wrapper)[2]?.attributes('tabindex')).toBe('-1')
    } finally {
      outside.remove()
    }
  })

  it('renders data-orientation and no aria-orientation on a horizontal root', async () => {
    const { wrapper } = mountGroup({ defaultValue: 'one' })
    await flushPromises()
    const root = wrapper.get('[role="group"]')
    expect(root.attributes('data-orientation')).toBe('horizontal')
    expect(root.attributes('aria-orientation')).toBeUndefined()
  })

  it('exposes button semantics and tabindex on non-button hosts', async () => {
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostToggleGroup,
              { 'aria-label': 'Align', defaultValue: 'center' },
              {
                default: () => [
                  h(
                    GhostToggleGroupItem,
                    { as: 'div', value: 'left' },
                    () => 'Left',
                  ),
                  h(
                    GhostToggleGroupItem,
                    { as: 'span', value: 'center' },
                    () => 'Center',
                  ),
                  h(
                    GhostToggleGroupItem,
                    { as: 'div', value: 'right', disabled: true },
                    () => 'Right',
                  ),
                  h(
                    GhostToggleGroupItem,
                    { as: 'div', value: 'custom', role: 'switch' },
                    () => 'Custom',
                  ),
                ],
              },
            )
        },
      }),
      { attachTo: document.body },
    )
    attached.push(wrapper)
    await flushPromises()

    const list = items(wrapper)
    expect(list[0]?.attributes('role')).toBe('button')
    expect(list[0]?.attributes('tabindex')).toBe('-1')
    expect(list[0]?.attributes('aria-disabled')).toBeUndefined()

    expect(list[1]?.attributes('role')).toBe('button')
    expect(list[1]?.attributes('tabindex')).toBe('0')

    expect(list[2]?.attributes('role')).toBe('button')
    expect(list[2]?.attributes('tabindex')).toBe('-1')
    expect(list[2]?.attributes('aria-disabled')).toBe('true')
    expect(list[2]?.attributes('disabled')).toBeUndefined()

    expect(list[3]?.attributes('role')).toBe('switch')
  })

  it('renders non-button role and tabindex during SSR', async () => {
    const app = createSSRApp(
      defineComponent({
        setup: () => () =>
          h(
            GhostToggleGroup,
            { 'aria-label': 'SSR non-button', defaultValue: 'two' },
            {
              default: () => [
                h(
                  GhostToggleGroupItem,
                  { as: 'div', value: 'one' },
                  () => 'One',
                ),
                h(
                  GhostToggleGroupItem,
                  { as: 'span', value: 'two' },
                  () => 'Two',
                ),
                h(
                  GhostToggleGroupItem,
                  { as: 'div', value: 'three', disabled: true },
                  () => 'Three',
                ),
              ],
            },
          ),
      }),
    )
    const html = await renderToString(app)
    expect(html).toContain('role="button"')
    expect(html).toContain('tabindex="0"')
    expect(html).toContain('tabindex="-1"')
    expect(html).toContain('aria-disabled="true"')
  })

  it('toggles non-button hosts with Enter and Space and prevents default', async () => {
    const updates: (string | string[] | undefined)[] = []
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostToggleGroup,
              {
                type: 'multiple',
                'aria-label': 'Format',
                'onUpdate:modelValue': (
                  value: string | string[] | undefined,
                ) => {
                  updates.push(value)
                },
              },
              {
                default: () => [
                  h(
                    GhostToggleGroupItem,
                    { as: 'div', value: 'bold' },
                    () => 'Bold',
                  ),
                  h(
                    GhostToggleGroupItem,
                    { as: 'span', value: 'italic' },
                    () => 'Italic',
                  ),
                ],
              },
            )
        },
      }),
      { attachTo: document.body },
    )
    attached.push(wrapper)
    await flushPromises()

    const [bold, italic] = items(wrapper)
    if (!bold || !italic) {
      throw new Error('Expected two toggle items')
    }
    const enterEvent = key(bold.element, 'Enter')
    await flushPromises()
    expect(enterEvent.defaultPrevented).toBe(true)
    expect(bold.attributes('aria-pressed')).toBe('true')
    expect(updates.at(-1)).toEqual(['bold'])

    const spaceEvent = key(italic.element, ' ')
    await flushPromises()
    expect(spaceEvent.defaultPrevented).toBe(true)
    expect(italic.attributes('aria-pressed')).toBe('true')
    expect(updates.at(-1)).toEqual(['bold', 'italic'])
  })

  it('ignores Enter and Space on disabled non-button hosts and when consumer prevents default', async () => {
    const updates: (string | string[] | undefined)[] = []
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostToggleGroup,
              {
                'aria-label': 'Format',
                'onUpdate:modelValue': (
                  value: string | string[] | undefined,
                ) => {
                  updates.push(value)
                },
              },
              {
                default: () => [
                  h(
                    GhostToggleGroupItem,
                    { as: 'div', value: 'disabled-item', disabled: true },
                    () => 'Disabled',
                  ),
                  h(
                    GhostToggleGroupItem,
                    {
                      as: 'span',
                      value: 'prevented-item',
                      onKeydown: (event: KeyboardEvent) => {
                        event.preventDefault()
                      },
                    },
                    () => 'Prevented',
                  ),
                ],
              },
            )
        },
      }),
      { attachTo: document.body },
    )
    attached.push(wrapper)
    await flushPromises()

    const [disabledItem, preventedItem] = items(wrapper)
    if (!disabledItem || !preventedItem) {
      throw new Error('Expected two toggle items')
    }
    const disabledSpace = key(disabledItem.element, ' ')
    await flushPromises()
    expect(disabledSpace.defaultPrevented).toBe(true)
    expect(disabledItem.attributes('aria-pressed')).toBe('false')

    const preventedEnter = key(preventedItem.element, 'Enter')
    await flushPromises()
    expect(preventedEnter.defaultPrevented).toBe(true)
    expect(preventedItem.attributes('aria-pressed')).toBe('false')
    expect(updates).toHaveLength(0)
  })

  it('does not toggle native button hosts on keydown alone', async () => {
    const { wrapper, updates } = mountGroup()
    await flushPromises()
    const first = items(wrapper)[0]
    if (!first) {
      throw new Error('Expected first toggle item')
    }
    const enterEvent = key(first.element, 'Enter')
    await flushPromises()
    expect(enterEvent.defaultPrevented).toBe(false)
    expect(updates).toHaveLength(0)
  })

  it('clears controlled single selection to empty state when active item is clicked', async () => {
    const { wrapper, updates } = mountGroup({ modelValue: 'one' })
    await flushPromises()
    expect(items(wrapper)[0]?.attributes('aria-pressed')).toBe('true')
    expect(items(wrapper)[0]?.attributes('data-state')).toBe('on')

    await items(wrapper)[0]?.trigger('click')
    await flushPromises()

    expect(updates).toEqual([undefined])
    for (const item of items(wrapper)) {
      expect(item.attributes('aria-pressed')).toBe('false')
      expect(item.attributes('data-state')).toBe('off')
    }

    await items(wrapper)[1]?.trigger('click')
    await flushPromises()
    expect(updates).toEqual([undefined, 'two'])
    expect(items(wrapper)[1]?.attributes('aria-pressed')).toBe('true')
  })

  it('preserves pressed state when controlled parent ignores deselection', async () => {
    const updates: (string | string[] | undefined)[] = []
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostToggleGroup,
              {
                type: 'single',
                modelValue: 'one',
                'aria-label': 'Test group',
                'onUpdate:modelValue': (
                  value: string | string[] | undefined,
                ) => {
                  updates.push(value)
                },
              },
              {
                default: () => [
                  h(GhostToggleGroupItem, { value: 'one' }, () => 'One'),
                  h(GhostToggleGroupItem, { value: 'two' }, () => 'Two'),
                ],
              },
            )
        },
      }),
      { attachTo: document.body },
    )
    attached.push(wrapper)
    await flushPromises()

    await items(wrapper)[0]?.trigger('click')
    await flushPromises()

    expect(updates).toEqual([undefined])
    expect(items(wrapper)[0]?.attributes('aria-pressed')).toBe('true')
  })

  it('keeps the pressed item as the Tab stop after the items remount', async () => {
    const key = ref(0)
    const wrapper = mount(
      () =>
        h(GhostToggleGroup, { modelValue: 'b', 'aria-label': 'Group' }, () =>
          h('div', { key: key.value }, [
            h(GhostToggleGroupItem, { value: 'a' }, () => 'A'),
            h(GhostToggleGroupItem, { value: 'b' }, () => 'B'),
          ]),
        ),
      { attachTo: document.body },
    )
    attached.push(wrapper)
    await flushPromises()

    key.value += 1
    await flushPromises()

    expect(items(wrapper).map((item) => item.attributes('tabindex'))).toEqual([
      '-1',
      '0',
    ])
  })
})
