import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp, defineComponent, h, nextTick, reactive, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'

import { waitForFormResetDeferral } from './form-reset'
import type { GhostTransferExposed, GhostTransferItem } from './ghost-transfer'
import GhostTransfer from './GhostTransfer.vue'

const ITEMS: readonly GhostTransferItem[] = Object.freeze(
  ['a', 'b', 'c', 'd'].map((value) =>
    Object.freeze({ value, label: value.toUpperCase() }),
  ),
)

const side = (name: 'source' | 'target') =>
  document.querySelector<HTMLElement>(`[data-part="${name}"]`)
const options = (name: 'source' | 'target') =>
  Array.from(side(name)?.querySelectorAll<HTMLElement>('[role="option"]') ?? [])
const values = (name: 'source' | 'target') =>
  options(name).map((option) => option.dataset['value'])
const marked = (name: 'source' | 'target') =>
  options(name)
    .filter((option) => option.getAttribute('aria-selected') === 'true')
    .map((option) => option.dataset['value'])
const button = (name: 'add' | 'remove') =>
  document.querySelector<HTMLButtonElement>(`[data-part="${name}"]`)
const live = () => document.querySelector('[role="status"]')?.textContent
const count = (name: 'source' | 'target') =>
  side(name)?.querySelector('[data-part="count"]')?.textContent

const settle = async () => {
  await nextTick()
  await nextTick()
  await nextTick()
}
const mark = async (name: 'source' | 'target', value: string) => {
  options(name)
    .find((option) => option.dataset['value'] === value)
    ?.click()
  await nextTick()
}
const move = async (name: 'add' | 'remove') => {
  button(name)?.click()
  await settle()
}
const press = async (
  target: Element | null | undefined,
  key: string,
  init: KeyboardEventInit = {},
) => {
  const event = new KeyboardEvent('keydown', {
    key,
    bubbles: true,
    cancelable: true,
    ...init,
  })
  target?.dispatchEvent(event)
  await settle()
  return event
}
const filter = async (name: 'source' | 'target', query: string) => {
  const input = side(name)?.querySelector('input')
  if (!input) throw new Error('No filter.')
  input.value = query
  input.dispatchEvent(new Event('input', { bubbles: true }))
  await settle()
  return input
}

describe('GhostTransfer', () => {
  const warn = vi.fn<(message: string) => void>()
  beforeEach(() => {
    warn.mockClear()
    vi.spyOn(console, 'warn').mockImplementation(warn)
  })
  afterEach(() => {
    vi.restoreAllMocks()
    document.body.innerHTML = ''
  })

  const render = (props: Record<string, unknown> = {}) =>
    mount(GhostTransfer, {
      props: {
        items: ITEMS,
        sourceLabel: 'Available',
        targetLabel: 'Granted',
        'aria-label': 'Permissions',
        ...props,
      },
      attachTo: document.body,
    })

  it('renders a named group with two named multiple lists', () => {
    const wrapper = render({ id: 'p', class: 'mine', defaultValue: ['b'] })
    expect(wrapper.attributes()).toMatchObject({
      id: 'p',
      role: 'group',
      'aria-label': 'Permissions',
    })
    expect(wrapper.classes()).toEqual(['ghost-transfer', 'mine'])
    expect(values('source')).toEqual(['a', 'c', 'd'])
    expect(values('target')).toEqual(['b'])
    for (const [name, label] of [
      ['source', 'Available'],
      ['target', 'Granted'],
    ] as const) {
      const list = side(name)?.querySelector('[role="listbox"]')
      expect(list?.getAttribute('aria-multiselectable')).toBe('true')
      expect(
        document.getElementById(list?.getAttribute('aria-labelledby') ?? '')
          ?.textContent,
      ).toBe(label)
    }
    expect(count('source')).toBe('0 of 3 selected')
    expect(button('add')?.getAttribute('aria-disabled')).toBe('true')
    expect(warn).not.toHaveBeenCalled()
  })

  it('appends added values in items order and keeps the rest when removing', async () => {
    const model = Object.freeze(['c', 'a'])
    const wrapper = render({ defaultValue: model })
    await mark('source', 'd')
    await mark('source', 'b')
    expect(button('add')?.textContent.trim()).toBe('Add 2 selected')
    expect(count('source')).toBe('2 of 2 selected')
    await move('add')
    expect(wrapper.emitted('update:modelValue')).toEqual([
      [['c', 'a', 'b', 'd']],
    ])
    expect(values('target')).toEqual(['a', 'b', 'c', 'd'])
    expect(marked('target')).toEqual([])
    expect(live()).toBe('2 added to Granted.')

    await mark('target', 'a')
    await move('remove')
    expect(wrapper.emitted('update:modelValue')?.[1]).toEqual([['c', 'b', 'd']])
    expect(live()).toBe('1 removed from Granted.')
    expect(model).toEqual(['c', 'a'])
  })

  it('keeps unknown values and collapses repeated ones on the next move', async () => {
    const wrapper = render({ defaultValue: ['x', 'a', 'x', 'a'], name: 'p' })
    const submitted = () =>
      Array.from(
        document.querySelectorAll<HTMLInputElement>('[type="hidden"]'),
        (input) => input.value,
      )
    expect(values('target')).toEqual(['a'])
    expect(submitted()).toEqual(['x', 'a'])
    await mark('source', 'b')
    await move('add')
    expect(wrapper.emitted('update:modelValue')).toEqual([[['x', 'a', 'b']]])
    await mark('target', 'a')
    await move('remove')
    expect(submitted()).toEqual(['x', 'b'])
  })

  it('changes and announces nothing when the parent refuses a move', async () => {
    const wrapper = render({ modelValue: [] })
    await mark('source', 'a')
    button('add')?.focus()
    await move('add')
    await move('add')
    expect(wrapper.emitted('update:modelValue')).toEqual([[['a']], [['a']]])
    expect(values('source')).toEqual(['a', 'b', 'c', 'd'])
    expect(marked('source')).toEqual(['a'])
    expect(document.activeElement).toBe(button('add'))
    expect(live()).toBe('')

    // The parent accepts later. That is its own update, so it is silent.
    await wrapper.setProps({ modelValue: ['a'] })
    await settle()
    expect(values('target')).toEqual(['a'])
    expect(live()).toBe('')
  })

  it('moves only what a filter shows, and keeps hidden marks', async () => {
    render({ filterable: true })
    for (const value of ['a', 'b', 'c']) await mark('source', value)
    const input = await filter('source', 'B')
    expect(live()).toBe('1 item')
    expect(button('add')?.textContent.trim()).toBe('Add 1 selected')
    expect(count('source')).toBe('3 of 4 selected')
    await move('add')
    expect(values('target')).toEqual(['b'])
    expect(
      side('source')?.querySelector('[data-part="empty"]')?.textContent,
    ).toBe('No matches')

    const escape = await press(input, 'Escape')
    expect(escape.defaultPrevented).toBe(true)
    expect(input.value).toBe('')
    expect(marked('source')).toEqual(['a', 'c'])
    expect((await press(input, 'Escape')).defaultPrevented).toBe(false)
    expect((await press(input, 'Enter')).defaultPrevented).toBe(true)
  })

  it('uses a custom filter', async () => {
    render({
      filterable: true,
      filter: (item: GhostTransferItem, query: string) => item.value > query,
    })
    await filter('source', 'b')
    expect(values('source')).toEqual(['c', 'd'])
  })

  it('moves the focused item with Enter when nothing visible is marked', async () => {
    render()
    const held = await press(options('source')[1], 'Enter', { repeat: true })
    expect(held.defaultPrevented).toBe(true)
    expect(values('target')).toEqual([])
    const composing = await press(options('source')[1], 'Enter', {
      isComposing: true,
    })
    expect(composing.defaultPrevented).toBe(false)
    await press(options('source')[1], 'Enter')
    expect(values('target')).toEqual(['b'])
    await mark('source', 'c')
    await press(options('source')[0], 'Enter')
    expect(values('target')).toEqual(['b', 'c'])
  })

  it('drops marks of items that disappear, become disabled or change side', async () => {
    const wrapper = render({ modelValue: [] })
    for (const value of ['a', 'b', 'c', 'd']) await mark('source', value)
    await wrapper.setProps({
      items: [
        { value: 'd', label: 'D' },
        { value: 'c', label: 'C', disabled: true },
        { value: 'b', label: 'B' },
      ],
      modelValue: ['b'],
    })
    await settle()
    expect(values('source')).toEqual(['d', 'c'])
    expect(marked('source')).toEqual(['d'])
    expect(marked('target')).toEqual([])
    await wrapper.setProps({ items: ITEMS, modelValue: [] })
    await settle()
    expect(marked('source')).toEqual(['d'])
  })

  it('drops the mark of an item that is disabled in place', async () => {
    const items = reactive<GhostTransferItem[]>(
      ITEMS.map((item) => ({ ...item })),
    )
    const wrapper = render({ items })
    await mark('source', 'a')
    await mark('source', 'b')
    Object.assign(items[0] as GhostTransferItem, { disabled: true })
    await settle()
    expect(marked('source')).toEqual(['b'])
    expect(button('add')?.textContent.trim()).toBe('Add 1 selected')
    await move('add')
    expect(wrapper.emitted('update:modelValue')).toEqual([[['b']]])
  })

  it('does not move a focused item that is disabled', async () => {
    const items = ITEMS.map((item) => ({ ...item, disabled: item.value < 'c' }))
    render({ items })
    await press(options('source')[0], 'Enter')
    expect(values('target')).toEqual([])
    await press(options('source')[2], 'Enter')
    expect(values('target')).toEqual(['c'])
  })

  it('keeps a disabled item on its side and in the form', async () => {
    const items = ITEMS.map((item) => ({ ...item, disabled: item.value < 'c' }))
    const wrapper = render({ items, defaultValue: ['a'], name: 'p' })
    await mark('source', 'b')
    await mark('target', 'a')
    expect([...marked('source'), ...marked('target')]).toEqual([])
    await move('remove')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(
      document.querySelector<HTMLInputElement>('[type="hidden"]')?.value,
    ).toBe('a')
  })

  it('warns about repeated item values and shows the first', () => {
    render({ items: [...ITEMS, { value: 'a', label: 'Again' }] })
    expect(values('source')).toEqual(['a', 'b', 'c', 'd'])
    expect(warn).toHaveBeenCalledOnce()
    expect(warn.mock.calls[0]?.[0]).toContain('GHOST194')
  })

  it('names the target list as invalid and describes an empty list', () => {
    render({ invalid: true })
    const [source, target] = (['source', 'target'] as const).map((name) =>
      side(name)?.querySelector('[role="listbox"]'),
    )
    expect(source?.hasAttribute('aria-invalid')).toBe(false)
    expect(target?.getAttribute('aria-invalid')).toBe('true')
    expect(source?.hasAttribute('aria-describedby')).toBe(false)
    expect(
      document.getElementById(target?.getAttribute('aria-describedby') ?? '')
        ?.textContent,
    ).toBe('No items')
  })

  it('stops every route when it or a fieldset around it is disabled', async () => {
    const disabled = ref(false)
    const update = vi.fn()
    mount(
      defineComponent({
        setup: () => () =>
          h('form', [
            h('fieldset', { disabled: disabled.value }, [
              h('fieldset', [
                h(GhostTransfer, {
                  items: ITEMS,
                  sourceLabel: 'Available',
                  targetLabel: 'Granted',
                  'aria-label': 'Permissions',
                  name: 'p',
                  filterable: true,
                  defaultValue: ['a'],
                  'onUpdate:modelValue': update,
                }),
              ]),
            ]),
          ]),
      }),
      { attachTo: document.body },
    )
    const form = document.querySelector('form')
    if (!form) throw new Error('No form.')
    const data = () => new FormData(form).getAll('p')
    await mark('source', 'b')
    expect(data()).toEqual(['a'])
    disabled.value = true
    await settle()
    await settle()
    const root = document.querySelector('.ghost-transfer')
    expect(root?.hasAttribute('data-disabled')).toBe(true)
    expect(
      Array.from(root?.querySelectorAll('[role="listbox"]') ?? [], (list) =>
        list.getAttribute('aria-disabled'),
      ),
    ).toEqual(['true', 'true'])
    expect(data()).toEqual([])
    await press(options('source')[0], 'Enter')
    await move('add')
    expect(update).not.toHaveBeenCalled()

    disabled.value = false
    await settle()
    await settle()
    expect(root?.hasAttribute('data-disabled')).toBe(false)
    await move('add')
    expect(update).toHaveBeenCalledExactlyOnceWith(['a', 'b'])
  })

  it('returns to the default with a form reset and clears marks and filters', async () => {
    const form = document.body.appendChild(document.createElement('form'))
    form.id = 'outside'
    const seed = ['a']
    const wrapper = render({
      form: 'outside',
      name: 'p',
      filterable: true,
      defaultValue: seed,
    })
    await wrapper.setProps({ defaultValue: ['c'] })
    await mark('source', 'b')
    await move('add')
    await mark('source', 'c')
    const input = await filter('source', 'c')
    expect(input.form).toBeNull()
    expect(new FormData(form).getAll('p')).toEqual(['a', 'b'])
    form.reset()
    await waitForFormResetDeferral()
    await settle()
    expect(new FormData(form).getAll('p')).toEqual(['a'])
    expect(input.value).toBe('')
    expect(marked('source')).toEqual([])
    form.reset()
    await waitForFormResetDeferral()
    expect(wrapper.emitted('update:modelValue')).toHaveLength(2)
  })

  it('passes the item, its side and its mark to the slot', async () => {
    mount(GhostTransfer, {
      props: {
        items: ITEMS.slice(0, 2),
        sourceLabel: 'Available',
        targetLabel: 'Granted',
        'aria-label': 'Permissions',
        defaultValue: ['b'],
      },
      slots: {
        item: (slot: {
          item: GhostTransferItem
          side: string
          marked: boolean
        }) => `${slot.item.label}-${slot.side}-${String(slot.marked)}`,
      },
      attachTo: document.body,
    })
    await mark('source', 'a')
    expect(options('source')[0]?.textContent).toBe('A-source-true')
    expect(options('target')[0]?.textContent).toBe('B-target-false')
  })

  it('focuses the source list, or the target list when the source is empty', async () => {
    const wrapper = render()
    const transfer = wrapper.vm as unknown as GhostTransferExposed
    expect(transfer.element).toBe(wrapper.element)
    transfer.focus()
    expect(document.activeElement).toBe(options('source')[0])
    await wrapper.setProps({ modelValue: ['a', 'b', 'c', 'd'] })
    transfer.focus()
    expect(document.activeElement).toBe(options('target')[0])
  })

  it('renders both lists on the server and hydrates without a mismatch', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const app = () =>
      createSSRApp(() =>
        h(GhostTransfer, {
          items: ITEMS,
          sourceLabel: 'Available',
          targetLabel: 'Granted',
          'aria-label': 'Permissions',
          name: 'p',
          filterable: true,
          defaultValue: ['b'],
        }),
      )
    const host = document.body.appendChild(document.createElement('div'))
    host.innerHTML = await renderToString(app())
    expect(values('target')).toEqual(['b'])
    app().mount(host)
    await settle()
    expect(error).not.toHaveBeenCalled()
    expect(warn).not.toHaveBeenCalled()
  })
})
