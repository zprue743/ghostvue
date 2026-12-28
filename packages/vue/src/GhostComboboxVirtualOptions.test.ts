import { mount } from '@vue/test-utils'
import {
  defineComponent,
  h,
  nextTick,
  reactive,
  shallowReactive,
  type VNodeChild,
} from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type {
  GhostComboboxValue,
  GhostComboboxVirtualItem,
} from './ghost-combobox'
import GhostCombobox from './GhostCombobox.vue'
import GhostComboboxContent from './GhostComboboxContent.vue'
import GhostComboboxEmpty from './GhostComboboxEmpty.vue'
import GhostComboboxGroup from './GhostComboboxGroup.vue'
import GhostComboboxInput from './GhostComboboxInput.vue'
import GhostComboboxOption from './GhostComboboxOption.vue'
import GhostComboboxVirtualOptions from './GhostComboboxVirtualOptions.vue'

/*
 * jsdom has no layout, so every option is mounted here. What is mounted, scroll
 * positions and sizes are tested in browsers
 * (tests/e2e/combobox-long-list.spec.ts).
 */

function createItems(
  prefix: string,
  count: number,
  change?: (at: number) => Partial<GhostComboboxVirtualItem>,
): GhostComboboxVirtualItem[] {
  return Array.from({ length: count }, (_, at) => ({
    value: `${prefix}-${String(at + 1)}`,
    label: `${prefix.toUpperCase()} ${String(at + 1)}`,
    ...change?.(at + 1),
  }))
}

const longOptions = (items: readonly GhostComboboxVirtualItem[]) =>
  h(GhostComboboxVirtualOptions, { items })

const wrappers: ReturnType<typeof mount>[] = []

/** A combobox around `render`, which runs again when `state` changes. */
function mountCombobox(
  render: () => VNodeChild,
  props: Record<string, unknown> = {},
) {
  const state: Record<string, unknown> = shallowReactive({ ...props })
  const wrapper = mount(
    defineComponent(
      () => () =>
        h(
          GhostCombobox,
          {
            'onUpdate:modelValue': (value: GhostComboboxValue) => {
              state['modelValue'] = value
            },
            ...state,
          },
          () => [
            h(GhostComboboxInput),
            h(GhostComboboxContent, { portal: false }, () => [
              render(),
              h(GhostComboboxEmpty, () => 'Nothing found'),
            ]),
          ],
        ),
    ),
    { attachTo: document.body },
  )
  wrappers.push(wrapper)
  const input = wrapper.get<HTMLInputElement>('[role="combobox"]')
  return {
    wrapper,
    state,
    input,
    press: (key: string) => input.trigger('keydown', { key }),
    announcement: () => wrapper.get('[data-part="announcer"]').text(),
    active: (): string | undefined => {
      const id = input.attributes('aria-activedescendant')
      return id === undefined
        ? undefined
        : document.getElementById(id)?.dataset['value']
    },
    positions: () =>
      wrapper
        .findAll('[role="option"]')
        .map(
          (option) =>
            `${String(option.attributes('data-value'))} ${String(option.attributes('aria-posinset'))}/${String(option.attributes('aria-setsize'))}`,
        ),
  }
}

afterEach(() => {
  for (const wrapper of wrappers.splice(0)) wrapper.unmount()
  vi.restoreAllMocks()
})

describe('GhostComboboxVirtualOptions', () => {
  it('mounts nothing until the list opens, then every item without a layout', async () => {
    const warn = vi.spyOn(console, 'warn')
    const { wrapper, input } = mountCombobox(() =>
      longOptions(createItems('a', 300)),
    )
    await nextTick()
    expect(wrapper.findAll('[role="option"]')).toHaveLength(0)
    expect(wrapper.find('[data-virtual-spacer]').exists()).toBe(false)

    await input.trigger('click')
    expect(wrapper.findAll('[role="option"]')).toHaveLength(300)
    expect(warn).not.toHaveBeenCalled()
  })

  it('shows the label, or the slot with the item and its index', async () => {
    const items = createItems('a', 2)
    const { wrapper } = mountCombobox(
      () => [
        longOptions(items),
        h(
          GhostComboboxVirtualOptions<
            GhostComboboxVirtualItem & { by: string }
          >,
          { items: [{ value: 'b', label: 'B', by: 'Lee' }] },
          {
            default: ({
              item,
              index,
            }: {
              item: { label: string; by: string }
              index: number
            }) => `${String(index)}: ${item.label} by ${item.by}`,
          },
        ),
      ],
      { defaultOpen: true },
    )
    await nextTick()
    expect(
      wrapper.findAll('[role="option"]').map((option) => option.text()),
    ).toEqual(['A 1', 'A 2', '0: B by Lee'])
  })

  it('is one list with ordinary options and other groups', async () => {
    const lists = shallowReactive({
      a: createItems('a', 3),
      b: createItems('b', 2),
      lead: ['first'],
    })
    const { press, active, positions } = mountCombobox(
      () => [
        lists.lead.map((value) =>
          h(GhostComboboxOption, { value, key: value }, () => value),
        ),
        h(GhostComboboxGroup, () => longOptions(lists.a)),
        h(GhostComboboxGroup, () => longOptions(lists.b)),
        h(GhostComboboxOption, { value: 'last' }, () => 'last'),
      ],
      { defaultOpen: true },
    )
    await nextTick()
    await nextTick()
    expect(positions()).toEqual([
      'first 1/7',
      'a-1 2/7',
      'a-2 3/7',
      'a-3 4/7',
      'b-1 5/7',
      'b-2 6/7',
      'last 7/7',
    ])

    const order: (string | undefined)[] = []
    for (let step = 0; step < 8; step += 1) {
      await press('ArrowDown')
      order.push(active())
    }
    expect(order).toEqual([
      'first',
      'a-1',
      'a-2',
      'a-3',
      'b-1',
      'b-2',
      'last',
      'first',
    ])

    lists.a = lists.a.slice(1)
    lists.lead = ['zero', 'first']
    await nextTick()
    await nextTick()
    expect(positions()).toEqual([
      'zero 1/7',
      'first 2/7',
      'a-2 3/7',
      'a-3 4/7',
      'b-1 5/7',
      'b-2 6/7',
      'last 7/7',
    ])
  })

  it('leaves options without such a part as they are', async () => {
    const isLong = shallowReactive({ value: false })
    const { wrapper } = mountCombobox(
      () => [
        h(GhostComboboxOption, { value: 'one' }, () => 'One'),
        isLong.value ? longOptions(createItems('a', 2)) : undefined,
      ],
      { defaultOpen: true },
    )
    await nextTick()
    const option = wrapper.get('[data-value="one"]')
    expect(option.attributes()).not.toHaveProperty('aria-posinset')
    expect(option.attributes()).not.toHaveProperty('aria-setsize')
    isLong.value = true
    await nextTick()
    expect(option.attributes('aria-setsize')).toBe('3')
    isLong.value = false
    await nextTick()
    expect(option.attributes()).not.toHaveProperty('aria-setsize')
  })

  it('skips disabled items and announces the enabled ones', async () => {
    const lists = shallowReactive({
      a: createItems('a', 60, (at) => ({ disabled: at > 1 && at < 52 })),
    })
    const { press, active, announcement } = mountCombobox(
      () => longOptions(lists.a),
      { defaultOpen: true },
    )
    await nextTick()
    expect(announcement()).toBe('10 results available')
    await press('ArrowDown')
    await press('ArrowDown')
    expect(active()).toBe('a-52')

    lists.a = createItems('a', 1)
    await nextTick()
    expect(announcement()).toBe('1 results available')
    lists.a = []
    await nextTick()
    expect(announcement()).toBe('No results available')
  })

  it('notices an item that is disabled in place', async () => {
    const items = reactive(createItems('a', 3))
    const { press, active, announcement } = mountCombobox(
      () => longOptions(items),
      { defaultOpen: true },
    )
    await nextTick()
    await press('ArrowDown')
    expect(active()).toBe('a-1')

    // Another highlight stays, and only the number changes.
    Object.assign(items[2] ?? {}, { disabled: true })
    await nextTick()
    expect(active()).toBe('a-1')
    expect(announcement()).toBe('2 results available')

    // The number of enabled items stays the same here.
    Object.assign(items[2] ?? {}, { disabled: false })
    Object.assign(items[0] ?? {}, { disabled: true })
    await nextTick()
    expect(active()).toBeUndefined()
  })

  it('follows the items for the listbox role and the empty message', async () => {
    const lists = shallowReactive({ a: createItems('a', 2) })
    const { wrapper } = mountCombobox(() => longOptions(lists.a), {
      defaultOpen: true,
    })
    await nextTick()
    const empty = wrapper.get<HTMLElement>('[data-part="empty"]')
    expect(wrapper.find('[role="listbox"]').exists()).toBe(true)
    expect(empty.element.style.display).toBe('none')
    lists.a = []
    await nextTick()
    expect(wrapper.find('[role="listbox"]').exists()).toBe(false)
    expect(empty.element.style.display).toBe('')
  })

  it('shows the label of a value set at the start before the list ever opened', async () => {
    const { input } = mountCombobox(() => longOptions(createItems('a', 300)), {
      defaultValue: 'a-250',
    })
    await nextTick()
    expect(input.element.value).toBe('A 250')
  })

  it('keeps the label and form value of a choice that is filtered out', async () => {
    const lists = shallowReactive({ a: createItems('a', 100) })
    const { wrapper, press, input, state } = mountCombobox(
      () => longOptions(lists.a),
      { defaultOpen: true, name: 'invoice' },
    )
    await nextTick()
    await press('End')
    await press('Enter')
    expect(state['modelValue']).toBe('a-100')
    expect(input.element.value).toBe('A 100')

    lists.a = createItems('a', 5)
    await nextTick()
    expect(input.element.value).toBe('A 100')
    expect(
      wrapper.get<HTMLInputElement>('input[name="invoice"]').element.value,
    ).toBe('a-100')

    // Also when the app goes back to a value the user has replaced since.
    state['modelValue'] = 'a-1'
    await nextTick()
    expect(input.element.value).toBe('A 1')
    lists.a = []
    await nextTick()
    expect(input.element.value).toBe('A 1')
    state['modelValue'] = 'a-100'
    await nextTick()
    expect(input.element.value).toBe('A 100')
  })

  it('keeps the label when the whole part leaves', async () => {
    const shown = shallowReactive({ value: true })
    const { input } = mountCombobox(
      () => (shown.value ? longOptions(createItems('a', 3)) : undefined),
      { defaultValue: 'a-2' },
    )
    await nextTick()
    shown.value = false
    await nextTick()
    expect(input.element.value).toBe('A 2')
  })

  it.each<[string, readonly GhostComboboxVirtualItem[]]>([
    ['leaves', createItems('a', 3).slice(0, 2)],
    ['becomes disabled', createItems('a', 3, (at) => ({ disabled: at === 3 }))],
  ])(
    'clears the highlight when its option %s, and keeps it otherwise',
    async (_name, next) => {
      const lists = shallowReactive<{ a: readonly GhostComboboxVirtualItem[] }>(
        { a: createItems('a', 3) },
      )
      const { press, active, state } = mountCombobox(
        () => longOptions(lists.a),
        { defaultOpen: true },
      )
      await nextTick()
      await press('End')
      lists.a = [...createItems('b', 2), ...createItems('a', 3)]
      await nextTick()
      expect(active()).toBe('a-3')
      lists.a = next
      await nextTick()
      expect(active()).toBeUndefined()
      await press('Enter')
      expect(state['modelValue']).toBeUndefined()
    },
  )

  it('highlights and chooses with the pointer', async () => {
    const { wrapper, active, state } = mountCombobox(
      () => longOptions(createItems('a', 3)),
      { defaultOpen: true },
    )
    await nextTick()
    const option = wrapper.get('[data-value="a-2"]')
    await option.trigger('pointermove')
    expect(active()).toBe('a-2')
    await option.trigger('click')
    expect(state['modelValue']).toBe('a-2')
  })

  it('names the first duplicate value', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    mountCombobox(
      () => [
        h(GhostComboboxOption, { value: 'a-2' }, () => 'Ordinary'),
        longOptions(createItems('a', 3)),
      ],
      { defaultOpen: true },
    )
    await nextTick()
    await nextTick()
    const messages = warn.mock.calls.map(([message]) => String(message))
    expect(messages).toEqual([
      expect.stringMatching(/GHOST276\].*the value "a-2"/) as string,
    ])
  })

  it('throws outside a combobox', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    expect(() =>
      mount(GhostComboboxVirtualOptions, { props: { items: [] } }),
    ).toThrow('GhostComboboxVirtualOptions must be used inside GhostCombobox')
  })
})
