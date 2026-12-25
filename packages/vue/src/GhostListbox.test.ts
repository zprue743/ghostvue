import { mount, type VueWrapper } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref, type PropType, type Ref } from 'vue'
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
  type MockInstance,
} from 'vitest'

import GhostContextMenu from './GhostContextMenu.vue'
import GhostContextMenuContent from './GhostContextMenuContent.vue'
import GhostContextMenuItem from './GhostContextMenuItem.vue'
import GhostContextMenuTrigger from './GhostContextMenuTrigger.vue'
import GhostListbox from './GhostListbox.vue'
import GhostListboxGroup from './GhostListboxGroup.vue'
import GhostListboxLabel from './GhostListboxLabel.vue'
import GhostListboxOption from './GhostListboxOption.vue'
import type {
  GhostListboxExposed,
  GhostListboxOptionSlotProps,
  GhostListboxSlotProps,
} from './ghost-listbox'
import { ghostKbdNavigator } from './use-ghost-kbd'

interface Item {
  value: string
  label: string
  disabled?: boolean
}

const FRUIT: Item[] = [
  { value: 'apple', label: 'Apple' },
  { value: 'banana', label: 'Banana' },
  { value: 'cherry', label: 'Cherry' },
  { value: 'date', label: 'Date' },
  { value: 'elder', label: 'Elderberry' },
]

const attached: VueWrapper[] = []
let warn: MockInstance<typeof console.warn>

beforeEach(() => {
  warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
})

afterEach(() => {
  for (const wrapper of attached.splice(0)) wrapper.unmount()
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

type Model = string | readonly string[] | undefined

interface Harness {
  wrapper: VueWrapper
  model: Ref<Model>
  items: Ref<Item[]>
  emits: unknown[]
  listbox: () => HTMLElement
  option: (value: string) => HTMLElement
  exposed: () => GhostListboxExposed
}

function mountListbox(
  props: Record<string, unknown> = {},
  options: {
    items?: Item[]
    controlled?: boolean
    initial?: Model
    reject?: boolean
    optionAttrs?: Record<string, unknown>
    rootAttrs?: Record<string, unknown>
  } = {},
): Harness {
  const model = ref<Model>(options.initial)
  const items = ref<Item[]>(options.items ?? FRUIT)
  const emits: unknown[] = []
  const listboxRef = ref<GhostListboxExposed | null>(null)
  const Host = defineComponent({
    setup() {
      return () =>
        h(
          GhostListbox,
          {
            ref: listboxRef,
            'aria-label': 'Fruit',
            ...props,
            ...(options.controlled ? { modelValue: model.value } : {}),
            ...options.rootAttrs,
            'onUpdate:modelValue': (value: string | string[] | undefined) => {
              emits.push(value)
              if (options.controlled && !options.reject) model.value = value
            },
          },
          {
            default: () =>
              items.value.map((item) =>
                h(
                  GhostListboxOption,
                  {
                    key: item.value,
                    value: item.value,
                    disabled: item.disabled ?? false,
                    ...options.optionAttrs,
                  },
                  { default: () => item.label },
                ),
              ),
          },
        )
    },
  })
  const wrapper = mount(Host, { attachTo: document.body })
  attached.push(wrapper)
  const listbox = (): HTMLElement => {
    const root = document.body.querySelector<HTMLElement>('[role="listbox"]')
    if (!root) throw new Error('listbox not rendered')
    return root
  }
  return {
    wrapper,
    model,
    items,
    emits,
    listbox,
    option: (value: string) =>
      wrapper.find(`[role="option"][data-value="${value}"]`)
        .element as HTMLElement,
    exposed: () => {
      if (!listboxRef.value) throw new Error('listbox not mounted')
      return listboxRef.value
    },
  }
}

function key(
  target: HTMLElement,
  keyName: string,
  init: KeyboardEventInit = {},
): KeyboardEvent {
  const event = new KeyboardEvent('keydown', {
    key: keyName,
    bubbles: true,
    cancelable: true,
    ...init,
  })
  target.dispatchEvent(event)
  return event
}

function click(target: HTMLElement, init: MouseEventInit = {}): void {
  target.dispatchEvent(
    new MouseEvent('mousedown', { bubbles: true, cancelable: true, ...init }),
  )
  if (document.activeElement !== target) target.focus()
  target.dispatchEvent(
    new MouseEvent('click', { bubbles: true, cancelable: true, ...init }),
  )
}

function tabStops(root: HTMLElement): HTMLElement[] {
  return [
    ...(root.matches('[tabindex="0"]') ? [root] : []),
    ...root.querySelectorAll<HTMLElement>('[tabindex="0"]'),
  ]
}

function selectedValues(root: HTMLElement): string[] {
  return [...root.querySelectorAll('[aria-selected="true"]')].map(
    (node) => node.getAttribute('data-value') ?? '',
  )
}

async function flushTicks(): Promise<void> {
  for (let index = 0; index < 4; index += 1) await nextTick()
}

function warnedWith(code: string): boolean {
  return warn.mock.calls.some((call) => String(call[0]).includes(code))
}

describe('GhostListbox semantics', () => {
  it('renders listbox and option roles with aria-selected on every option', async () => {
    const { listbox, option } = mountListbox({ defaultValue: 'banana' })
    await nextTick()
    const root = listbox()
    expect(root.getAttribute('role')).toBe('listbox')
    expect(root.getAttribute('aria-orientation')).toBe('vertical')
    expect(root.hasAttribute('aria-multiselectable')).toBe(false)
    expect(root.getAttribute('data-part')).toBe('listbox')
    for (const item of FRUIT) {
      expect(option(item.value).getAttribute('aria-selected')).toBe(
        item.value === 'banana' ? 'true' : 'false',
      )
      expect(option(item.value).getAttribute('data-part')).toBe('option')
    }
    expect(option('banana').getAttribute('data-state')).toBe('checked')
  })

  it('sets aria-multiselectable only in multiple mode', () => {
    const { listbox } = mountListbox({ multiple: true })
    expect(listbox().getAttribute('aria-multiselectable')).toBe('true')
    expect(listbox().hasAttribute('data-multiple')).toBe(true)
  })

  it('renders aria-orientation for horizontal lists', () => {
    const { listbox } = mountListbox({ orientation: 'horizontal' })
    expect(listbox().getAttribute('aria-orientation')).toBe('horizontal')
  })

  it('disables every option and makes the root the tab stop when disabled', async () => {
    const { listbox, option } = mountListbox({
      disabled: true,
      defaultValue: 'cherry',
    })
    await nextTick()
    const root = listbox()
    expect(root.getAttribute('aria-disabled')).toBe('true')
    expect(tabStops(root)).toEqual([root])
    expect(option('apple').getAttribute('aria-disabled')).toBe('true')
    expect(option('cherry').getAttribute('aria-selected')).toBe('true')
    click(option('banana'))
    key(root, 'ArrowDown')
    expect(selectedValues(root)).toEqual(['cherry'])
  })

  it('warns when the listbox has no accessible name', () => {
    mountListbox({}, { rootAttrs: { 'aria-label': undefined } })
    expect(warnedWith('GHOST030')).toBe(true)
  })
})

describe('GhostListbox tab stop', () => {
  it('keeps exactly one tab stop, starting on the first selected enabled option', async () => {
    const { listbox, option } = mountListbox({
      multiple: true,
      defaultValue: ['date', 'banana'],
    })
    await nextTick()
    expect(tabStops(listbox())).toEqual([option('banana')])
  })

  it('moves the entry stop when keyed options are reordered', async () => {
    const { listbox, option, items } = mountListbox({
      multiple: true,
      defaultValue: ['banana', 'cherry'],
    })
    await nextTick()
    expect(tabStops(listbox())).toEqual([option('banana')])
    const banana = option('banana')
    // Reverse the two selected options; keys keep the same elements.
    items.value = [FRUIT[0], FRUIT[2], FRUIT[1], FRUIT[3], FRUIT[4]].filter(
      (item): item is Item => item !== undefined,
    )
    await nextTick()
    await nextTick()
    expect(option('banana')).toBe(banana)
    expect(tabStops(listbox())).toEqual([option('cherry')])
  })

  it('reports focused only on the duplicate that owns the value and holds focus', async () => {
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostListbox,
              { 'aria-label': 'Duplicates' },
              {
                default: () =>
                  ['first', 'second'].map((key) =>
                    h(
                      GhostListboxOption,
                      { key, value: 'same', 'data-key': key },
                      {
                        default: (slot: GhostListboxOptionSlotProps) =>
                          slot.focused ? `${key} focused` : key,
                      },
                    ),
                  ),
              },
            )
        },
      }),
      { attachTo: document.body },
    )
    attached.push(wrapper)
    await nextTick()
    const byKey = (key: string) =>
      wrapper.find(`[data-key="${key}"]`).element as HTMLElement
    byKey('first').focus()
    await nextTick()
    expect(document.activeElement).toBe(byKey('first'))
    expect(byKey('first').textContent).toBe('first focused')
    expect(byKey('second').textContent).toBe('second')
  })

  it('recovers to a replacement inserted at the removed position in the same update', async () => {
    const { items, option } = mountListbox()
    await nextTick()
    option('banana').focus()
    expect(document.activeElement).toBe(option('banana'))
    // [apple, banana, cherry, ...] -> [apple, blueberry, cherry, ...]
    items.value = items.value.map((item) =>
      item.value === 'banana'
        ? { value: 'blueberry', label: 'Blueberry' }
        : item,
    )
    // Update, recovery after it, then the re-render of the new tab stop.
    await nextTick()
    await nextTick()
    await nextTick()
    expect(option('blueberry').getAttribute('tabindex')).toBe('0')
    expect(option('cherry').getAttribute('tabindex')).toBe('-1')
    expect(document.activeElement).toBe(option('blueberry'))
  })

  it('recovers to the duplicate that inherits the value when its focused owner is removed', async () => {
    const keys = ref(['first', 'second'])
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostListbox,
              { 'aria-label': 'Duplicates' },
              {
                default: () => [
                  ...keys.value.map((key) =>
                    h(
                      GhostListboxOption,
                      { key, value: 'same', 'data-key': key },
                      { default: () => key },
                    ),
                  ),
                  h(
                    GhostListboxOption,
                    { key: 'other', value: 'other', 'data-key': 'other' },
                    { default: () => 'Other' },
                  ),
                ],
              },
            )
        },
      }),
      { attachTo: document.body },
    )
    attached.push(wrapper)
    await nextTick()
    const byKey = (key: string) =>
      wrapper.find(`[data-key="${key}"]`).element as HTMLElement
    byKey('first').focus()
    expect(document.activeElement).toBe(byKey('first'))
    // The second duplicate directly follows the removed owner and takes over
    // its value, so it is the first enabled option after it.
    keys.value = ['second']
    await nextTick()
    await nextTick()
    expect(byKey('second').getAttribute('aria-disabled')).toBeNull()
    expect(byKey('second').getAttribute('tabindex')).toBe('0')
    expect(byKey('other').getAttribute('tabindex')).toBe('-1')
    expect(document.activeElement).toBe(byKey('second'))
  })

  it('gives a duplicate value to the first rendered option after a keyed swap', async () => {
    const order = ref(['first', 'second'])
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostListbox,
              { 'aria-label': 'Duplicates' },
              {
                default: () => [
                  ...order.value.map((key) =>
                    h(
                      GhostListboxOption,
                      { key, value: 'same', 'data-key': key },
                      { default: () => key },
                    ),
                  ),
                  h(
                    GhostListboxOption,
                    { key: 'other', value: 'other' },
                    { default: () => 'Other' },
                  ),
                ],
              },
            )
        },
      }),
      { attachTo: document.body },
    )
    attached.push(wrapper)
    await nextTick()
    const byKey = (key: string) =>
      wrapper.find(`[data-key="${key}"]`).element as HTMLElement
    expect(byKey('first').getAttribute('tabindex')).toBe('0')
    expect(byKey('second').getAttribute('aria-disabled')).toBe('true')
    const second = byKey('second')
    order.value = ['second', 'first']
    await nextTick()
    await nextTick()
    expect(byKey('second')).toBe(second)
    expect(byKey('second').getAttribute('aria-disabled')).toBeNull()
    expect(byKey('second').getAttribute('tabindex')).toBe('0')
    expect(byKey('first').getAttribute('aria-disabled')).toBe('true')
    expect(byKey('first').getAttribute('tabindex')).toBe('-1')
  })

  it('moves focus to the new owner when a keyed swap moves the focused duplicate behind its twin', async () => {
    const order = ref(['first', 'second'])
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostListbox,
              { 'aria-label': 'Duplicates' },
              {
                default: () =>
                  order.value.map((key) =>
                    h(
                      GhostListboxOption,
                      { key, value: 'same', 'data-key': key },
                      { default: () => key },
                    ),
                  ),
              },
            )
        },
      }),
      { attachTo: document.body },
    )
    attached.push(wrapper)
    await nextTick()
    const byKey = (key: string) =>
      wrapper.find(`[data-key="${key}"]`).element as HTMLElement
    const first = byKey('first')
    const second = byKey('second')
    first.focus()
    expect(document.activeElement).toBe(first)
    order.value = ['second', 'first']
    await nextTick()
    await nextTick()
    expect(first.getAttribute('aria-disabled')).toBe('true')
    expect(document.activeElement).toBe(second)
    expect(second.getAttribute('tabindex')).toBe('0')
  })

  it('keeps a stop the user chose when options are reordered', async () => {
    const { listbox, option, items } = mountListbox({
      multiple: true,
      defaultValue: ['banana', 'cherry'],
    })
    await nextTick()
    option('banana').focus()
    items.value = [...FRUIT].reverse()
    await nextTick()
    await nextTick()
    expect(tabStops(listbox())).toEqual([option('banana')])
  })

  it('falls back to the first enabled option', async () => {
    const items = [{ value: 'a', label: 'A', disabled: true }, ...FRUIT]
    const { listbox, option } = mountListbox({}, { items })
    await nextTick()
    expect(tabStops(listbox())).toEqual([option('apple')])
  })

  it('uses the first enabled option after mount when the model is stale', async () => {
    const { listbox, option } = mountListbox({ defaultValue: 'missing' })
    await nextTick()
    await nextTick()
    expect(tabStops(listbox())).toEqual([option('apple')])
  })

  it('makes an empty root the stop and hands it to the first option that mounts', async () => {
    const { listbox, items, option } = mountListbox({}, { items: [] })
    await nextTick()
    const root = listbox()
    expect(tabStops(root)).toEqual([root])
    root.focus()
    items.value = [{ value: 'x', label: 'X' }]
    await nextTick()
    await nextTick()
    expect(tabStops(root)).toEqual([option('x')])
    expect(document.activeElement).toBe(option('x'))
  })

  it.each(['0', '-1'])(
    'keeps the owned roving tab stop over a consumer tabindex="%s"',
    async (tabindex) => {
      const populated = mountListbox(
        {},
        {
          rootAttrs: {
            tabindex,
            class: 'extra',
            style: 'color: red',
            'data-test': 'root',
            'aria-describedby': 'hint',
          },
        },
      )
      await nextTick()
      const root = populated.listbox()
      expect(root.hasAttribute('tabindex')).toBe(false)
      expect(tabStops(root)).toEqual([populated.option('apple')])
      expect(root.classList).toContain('ghost-listbox')
      expect(root.classList).toContain('extra')
      expect(root.style.color).toBe('red')
      expect(root.getAttribute('data-test')).toBe('root')
      expect(root.getAttribute('aria-describedby')).toBe('hint')
      populated.wrapper.unmount()
      attached.splice(attached.indexOf(populated.wrapper), 1)

      for (const props of [{}, { disabled: true }]) {
        const { listbox, wrapper } = mountListbox(props, {
          items: props.disabled ? FRUIT : [],
          rootAttrs: { tabindex },
        })
        await nextTick()
        expect(listbox().getAttribute('tabindex')).toBe('0')
        expect(tabStops(listbox())).toEqual([listbox()])
        wrapper.unmount()
        attached.splice(attached.indexOf(wrapper), 1)
      }
    },
  )

  it('runs consumer root listeners that fall through', async () => {
    const onFocusin = vi.fn()
    const { option } = mountListbox({}, { rootAttrs: { onFocusin } })
    await nextTick()
    option('apple').focus()
    expect(onFocusin).toHaveBeenCalledTimes(1)
  })

  it('exposes activeValue and the option active / focused slot props', async () => {
    const seen: GhostListboxSlotProps[] = []
    const optionProps = new Map<string, GhostListboxOptionSlotProps>()
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostListbox,
              { 'aria-label': 'Fruit', defaultValue: 'banana' },
              {
                default: (slot: GhostListboxSlotProps) => {
                  seen.push(slot)
                  return FRUIT.map((item) =>
                    h(
                      GhostListboxOption,
                      { key: item.value, value: item.value },
                      {
                        default: (props: GhostListboxOptionSlotProps) => {
                          optionProps.set(item.value, props)
                          return item.label
                        },
                      },
                    ),
                  )
                },
              },
            )
        },
      }),
      { attachTo: document.body },
    )
    attached.push(wrapper)
    await nextTick()
    expect(seen.at(-1)?.activeValue).toBe('banana')
    expect(optionProps.get('banana')).toMatchObject({
      active: true,
      focused: false,
      selected: true,
    })
    const banana = wrapper.find('[data-value="banana"]').element as HTMLElement
    banana.focus()
    await nextTick()
    expect(optionProps.get('banana')?.focused).toBe(true)
    key(banana, 'ArrowDown')
    await nextTick()
    expect(seen.at(-1)?.activeValue).toBe('cherry')
    expect(optionProps.get('cherry')).toMatchObject({
      active: true,
      focused: true,
    })
    ;(document.activeElement as HTMLElement).blur()
    await nextTick()
    expect(optionProps.get('cherry')).toMatchObject({
      active: true,
      focused: false,
    })
    expect(seen.at(-1)?.activeValue).toBe('cherry')
  })
})

describe('GhostListbox single selection', () => {
  it('selects by click and emits once; clicking the selected option emits nothing', async () => {
    const { option, emits } = mountListbox()
    click(option('cherry'))
    expect(emits).toEqual(['cherry'])
    await nextTick()
    click(option('cherry'))
    expect(emits).toEqual(['cherry'])
  })

  it('moves focus without selecting and selects with Space and Enter', async () => {
    const { option, emits } = mountListbox({ defaultValue: 'apple' })
    await nextTick()
    option('apple').focus()
    key(option('apple'), 'ArrowDown')
    expect(document.activeElement).toBe(option('banana'))
    expect(emits).toEqual([])
    const space = key(option('banana'), ' ')
    expect(space.defaultPrevented).toBe(true)
    expect(emits).toEqual(['banana'])
    await nextTick()
    key(option('banana'), 'ArrowDown')
    key(option('cherry'), 'Enter')
    expect(emits).toEqual(['banana', 'cherry'])
  })

  it('follows focus with selectionFollowsFocus for arrows, Home / End, and typeahead', async () => {
    const { option, emits } = mountListbox({
      selectionFollowsFocus: true,
      defaultValue: 'apple',
    })
    await nextTick()
    option('apple').focus()
    key(option('apple'), 'ArrowDown')
    key(option('banana'), 'End')
    key(option('elder'), 'Home')
    key(option('apple'), 'd')
    expect(emits).toEqual(['banana', 'elder', 'apple', 'date'])
    expect(document.activeElement).toBe(option('date'))
  })

  it('stays put at the ends unless loop is set', async () => {
    const stuck = mountListbox()
    await nextTick()
    stuck.option('apple').focus()
    key(stuck.option('apple'), 'ArrowUp')
    expect(document.activeElement).toBe(stuck.option('apple'))
    stuck.wrapper.unmount()

    const looping = mountListbox({ loop: true })
    await nextTick()
    looping.option('apple').focus()
    key(looping.option('apple'), 'ArrowUp')
    expect(document.activeElement).toBe(looping.option('elder'))
    key(looping.option('elder'), 'ArrowDown')
    expect(document.activeElement).toBe(looping.option('apple'))
  })

  it('skips disabled options with arrows and Home / End', async () => {
    const items = FRUIT.map((item) => ({
      ...item,
      disabled: item.value === 'banana' || item.value === 'elder',
    }))
    const { option } = mountListbox({}, { items })
    await nextTick()
    option('apple').focus()
    key(option('apple'), 'ArrowDown')
    expect(document.activeElement).toBe(option('cherry'))
    key(option('cherry'), 'End')
    expect(document.activeElement).toBe(option('date'))
  })

  it('maps horizontal arrows to reading order, flipped in RTL', async () => {
    const { option, listbox } = mountListbox({ orientation: 'horizontal' })
    await nextTick()
    option('apple').focus()
    key(option('apple'), 'ArrowDown')
    expect(document.activeElement).toBe(option('apple'))
    key(option('apple'), 'ArrowRight')
    expect(document.activeElement).toBe(option('banana'))
    listbox().setAttribute('dir', 'rtl')
    key(option('banana'), 'ArrowRight')
    expect(document.activeElement).toBe(option('apple'))
  })

  it('follows the direction dir="auto" resolves to, not the document', async () => {
    document.documentElement.setAttribute('dir', 'rtl')
    try {
      const { option } = mountListbox(
        { orientation: 'horizontal' },
        { rootAttrs: { dir: 'auto' } },
      )
      await nextTick()
      option('banana').focus()
      key(option('banana'), 'ArrowLeft')
      expect(document.activeElement).toBe(option('apple'))
      key(option('apple'), 'ArrowRight')
      expect(document.activeElement).toBe(option('banana'))
    } finally {
      document.documentElement.removeAttribute('dir')
    }
  })

  it('treats Ctrl+A as unhandled in single mode', async () => {
    const { option, emits } = mountListbox()
    await nextTick()
    option('apple').focus()
    const event = key(option('apple'), 'a', { ctrlKey: true })
    expect(event.defaultPrevented).toBe(false)
    expect(emits).toEqual([])
  })

  it('clears a controlled single model with undefined and stays controlled', async () => {
    const { model, listbox, option, emits } = mountListbox(
      {},
      { controlled: true, initial: 'apple' },
    )
    await nextTick()
    model.value = undefined
    await nextTick()
    expect(selectedValues(listbox())).toEqual([])
    click(option('banana'))
    await nextTick()
    expect(emits).toEqual(['banana'])
    expect(selectedValues(listbox())).toEqual(['banana'])
  })

  it('follows the parent when it rejects a controlled change', async () => {
    const { listbox, option, emits } = mountListbox(
      {},
      { controlled: true, initial: 'apple', reject: true },
    )
    await nextTick()
    click(option('cherry'))
    await nextTick()
    expect(emits).toEqual(['cherry'])
    expect(selectedValues(listbox())).toEqual(['apple'])
  })
})

describe('GhostListbox multiple selection', () => {
  it('copies defaultValue at setup and emits new arrays', async () => {
    const seed = ['banana']
    const { option, emits } = mountListbox({
      multiple: true,
      defaultValue: seed,
    })
    seed.push('cherry')
    await nextTick()
    click(option('apple'))
    expect(emits).toEqual([['banana', 'apple']])
    expect(emits[0]).not.toBe(seed)
  })

  it('tolerates frozen controlled arrays and never mutates them', async () => {
    const frozen = Object.freeze(['apple'])
    const { option, emits } = mountListbox(
      { multiple: true },
      { controlled: true, initial: frozen },
    )
    await nextTick()
    click(option('banana'))
    expect(emits).toEqual([['apple', 'banana']])
    expect(frozen).toEqual(['apple'])
  })

  it('toggles with Space and sets the anchor; Shift+Space ranges from it', async () => {
    const { option, emits } = mountListbox({ multiple: true })
    await nextTick()
    option('apple').focus()
    key(option('apple'), 'ArrowDown')
    key(option('banana'), ' ')
    expect(emits.at(-1)).toEqual(['banana'])
    await nextTick()
    key(option('banana'), 'ArrowDown')
    key(option('cherry'), 'ArrowDown')
    key(option('date'), ' ', { shiftKey: true })
    expect(emits.at(-1)).toEqual(['banana', 'cherry', 'date'])
  })

  it('Shift+Arrow toggles the newly focused option and leaves the anchor', async () => {
    const { option, emits } = mountListbox({ multiple: true })
    await nextTick()
    option('banana').focus()
    key(option('banana'), ' ')
    await nextTick()
    key(option('banana'), 'ArrowDown', { shiftKey: true })
    expect(document.activeElement).toBe(option('cherry'))
    expect(emits.at(-1)).toEqual(['banana', 'cherry'])
    await nextTick()
    key(option('cherry'), 'ArrowDown', { shiftKey: true })
    await nextTick()
    key(option('date'), 'ArrowDown')
    // Shift+Space still ranges from banana, the original anchor.
    key(option('elder'), ' ', { shiftKey: true })
    expect(emits.at(-1)).toEqual(['banana', 'cherry', 'date', 'elder'])
  })

  it('Ctrl+Shift+Home / End select to the ends and move focus there', async () => {
    const { option, emits } = mountListbox({ multiple: true })
    await nextTick()
    option('cherry').focus()
    key(option('cherry'), 'End', { ctrlKey: true, shiftKey: true })
    expect(emits.at(-1)).toEqual(['cherry', 'date', 'elder'])
    expect(document.activeElement).toBe(option('elder'))
    await nextTick()
    key(option('elder'), 'Home', { ctrlKey: true, shiftKey: true })
    expect(emits.at(-1)).toEqual(['cherry', 'date', 'elder', 'apple', 'banana'])
    expect(document.activeElement).toBe(option('apple'))
  })

  it('Ctrl+A selects every enabled option, then deselects them all', async () => {
    const items = FRUIT.map((item) => ({
      ...item,
      disabled: item.value === 'date',
    }))
    const { option, emits } = mountListbox({ multiple: true }, { items })
    await nextTick()
    option('apple').focus()
    const first = key(option('apple'), 'a', { ctrlKey: true })
    expect(first.defaultPrevented).toBe(true)
    expect(emits.at(-1)).toEqual(['apple', 'banana', 'cherry', 'elder'])
    await nextTick()
    key(option('apple'), 'a', { ctrlKey: true })
    expect(emits.at(-1)).toEqual([])
  })

  it('uses Cmd instead of Ctrl on Apple platforms', async () => {
    vi.spyOn(ghostKbdNavigator, 'read').mockReturnValue({
      platform: 'MacIntel',
      userAgent: 'Mac OS X',
    })
    const { option, emits } = mountListbox({ multiple: true })
    await nextTick()
    option('apple').focus()
    const ctrl = key(option('apple'), 'a', { ctrlKey: true })
    expect(ctrl.defaultPrevented).toBe(false)
    expect(emits).toEqual([])
    key(option('apple'), 'a', { metaKey: true })
    expect(emits).toHaveLength(1)
    // Cmd+click toggles; a Ctrl+click is the context-menu path.
    await nextTick()
    click(option('banana'), { ctrlKey: true })
    expect(emits).toHaveLength(1)
    click(option('banana'), { metaKey: true })
    expect(emits.at(-1)).toEqual(['apple', 'cherry', 'date', 'elder'])
  })

  it('leaves unlisted chords alone and keeps typeahead through a lone Shift', async () => {
    const { option } = mountListbox({ multiple: true })
    await nextTick()
    option('apple').focus()
    expect(
      key(option('apple'), 'ArrowDown', { ctrlKey: true }).defaultPrevented,
    ).toBe(false)
    expect(
      key(option('apple'), 'End', { shiftKey: true }).defaultPrevented,
    ).toBe(false)
    expect(document.activeElement).toBe(option('apple'))
    key(option('apple'), 'e')
    key(option('elder'), 'Shift', { shiftKey: true })
    key(option('elder'), 'l')
    expect(document.activeElement).toBe(option('elder'))
  })

  it('clears typeahead on a non-printable Alt chord but not on a lone Alt', async () => {
    const { option } = mountListbox({ multiple: true })
    await nextTick()
    option('apple').focus()
    key(option('apple'), 'd')
    expect(document.activeElement).toBe(option('date'))
    // Alt chords stay unhandled, yet Alt+ArrowDown ends the query, so the
    // next "e" starts a new one ("de" would match nothing and stay on date).
    expect(
      key(option('date'), 'ArrowDown', { altKey: true }).defaultPrevented,
    ).toBe(false)
    expect(document.activeElement).toBe(option('date'))
    key(option('date'), 'e')
    expect(document.activeElement).toBe(option('elder'))

    // A lone Alt keydown keeps the buffer: "d" then "a" is "da" (date), not
    // a fresh "a" (apple).
    // Home is non-printable, so it also starts the next query fresh.
    key(option('elder'), 'Home')
    expect(document.activeElement).toBe(option('apple'))
    key(option('apple'), 'd')
    key(option('date'), 'Alt', { altKey: true })
    key(option('date'), 'a')
    expect(document.activeElement).toBe(option('date'))
  })

  it('puts Space inside an active typeahead query', async () => {
    const items = [
      { value: 'design', label: 'Design review' },
      { value: 'designsys', label: 'Design system' },
      { value: 'docs', label: 'Docs' },
    ]
    const { option, emits } = mountListbox({ multiple: true }, { items })
    await nextTick()
    option('docs').focus()
    for (const char of 'design s')
      key(document.activeElement as HTMLElement, char)
    expect(document.activeElement).toBe(option('designsys'))
    expect(emits).toEqual([])
  })

  it('ignores IME composition keys', async () => {
    const { option, emits } = mountListbox({ multiple: true })
    await nextTick()
    option('apple').focus()
    key(option('apple'), 'ArrowDown', { isComposing: true })
    key(option('apple'), ' ', { isComposing: true })
    expect(document.activeElement).toBe(option('apple'))
    expect(emits).toEqual([])
  })

  describe('pointer', () => {
    it('toggle behavior: click toggles, Shift+click adds the range', async () => {
      const { option, emits } = mountListbox({ multiple: true })
      await nextTick()
      click(option('banana'))
      await nextTick()
      click(option('date'), { shiftKey: true })
      expect(emits.at(-1)).toEqual(['banana', 'cherry', 'date'])
      await nextTick()
      click(option('cherry'))
      expect(emits.at(-1)).toEqual(['banana', 'date'])
    })

    it('replace behavior: click replaces, Ctrl+click toggles, Shift+click replaces with the range', async () => {
      const { option, emits } = mountListbox({
        multiple: true,
        selectionBehavior: 'replace',
      })
      await nextTick()
      click(option('apple'))
      await nextTick()
      click(option('cherry'), { shiftKey: true })
      expect(emits.at(-1)).toEqual(['apple', 'banana', 'cherry'])
      await nextTick()
      click(option('banana'), { ctrlKey: true })
      expect(emits.at(-1)).toEqual(['apple', 'cherry'])
      await nextTick()
      click(option('elder'))
      expect(emits.at(-1)).toEqual(['elder'])
    })

    it('prevents text selection on Shift+mousedown and focus on disabled options', async () => {
      const items = FRUIT.map((item) => ({
        ...item,
        disabled: item.value === 'date',
      }))
      const { option, emits } = mountListbox({ multiple: true }, { items })
      await nextTick()
      const shift = new MouseEvent('mousedown', {
        bubbles: true,
        cancelable: true,
        shiftKey: true,
      })
      option('banana').dispatchEvent(shift)
      expect(shift.defaultPrevented).toBe(true)
      expect(document.activeElement).toBe(option('banana'))
      const disabled = new MouseEvent('mousedown', {
        bubbles: true,
        cancelable: true,
      })
      option('date').dispatchEvent(disabled)
      expect(disabled.defaultPrevented).toBe(true)
      // A secondary-button press must not focus a disabled option either.
      const secondary = new MouseEvent('mousedown', {
        bubbles: true,
        cancelable: true,
        button: 2,
      })
      option('date').dispatchEvent(secondary)
      expect(secondary.defaultPrevented).toBe(true)
      option('date').dispatchEvent(
        new MouseEvent('click', { bubbles: true, cancelable: true }),
      )
      expect(emits).toEqual([])
    })
  })

  describe('values without a mounted option', () => {
    const visible = FRUIT.slice(0, 3)

    it('Shift+click in replace emits only the range in rendered order', async () => {
      const { option, emits } = mountListbox(
        { multiple: true, selectionBehavior: 'replace' },
        { controlled: true, initial: ['hidden', 'cherry'], items: visible },
      )
      await nextTick()
      click(option('cherry'), { ctrlKey: true })
      await nextTick()
      click(option('cherry'), { ctrlKey: true })
      await nextTick()
      click(option('apple'), { shiftKey: true })
      expect(emits.at(-1)).toEqual(['apple', 'banana', 'cherry'])
    })

    it('Shift+click in toggle, Ctrl+A, and Space keep the hidden member', async () => {
      const shift = mountListbox(
        { multiple: true },
        { controlled: true, initial: ['hidden', 'apple'], items: visible },
      )
      await nextTick()
      click(shift.option('cherry'), { shiftKey: true })
      expect(shift.emits.at(-1)).toEqual([
        'hidden',
        'apple',
        'banana',
        'cherry',
      ])
      shift.wrapper.unmount()

      const all = mountListbox(
        { multiple: true },
        { controlled: true, initial: ['hidden', 'a'], items: visible },
      )
      await nextTick()
      all.option('apple').focus()
      key(all.option('apple'), 'a', { ctrlKey: true })
      expect(all.emits.at(-1)).toEqual([
        'hidden',
        'a',
        'apple',
        'banana',
        'cherry',
      ])
      await nextTick()
      key(all.option('apple'), ' ')
      expect(all.emits.at(-1)).toEqual(['hidden', 'a', 'banana', 'cherry'])
    })
  })

  it('reads duplicates in a controlled model once and emits duplicate-free arrays', async () => {
    const { listbox, option, emits } = mountListbox(
      { multiple: true },
      { controlled: true, initial: ['apple', 'apple'] },
    )
    await nextTick()
    expect(selectedValues(listbox())).toEqual(['apple'])
    click(option('banana'))
    expect(emits.at(-1)).toEqual(['apple', 'banana'])
  })

  it('warns and ignores selectionFollowsFocus in multiple mode', async () => {
    const { option, emits } = mountListbox({
      multiple: true,
      selectionFollowsFocus: true,
    })
    expect(warnedWith('GHOST037')).toBe(true)
    await nextTick()
    option('apple').focus()
    key(option('apple'), 'ArrowDown')
    expect(emits).toEqual([])
  })

  it('warns when multiple changes after setup and keeps the original mode', async () => {
    const multiple = ref(false)
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostListbox,
              { 'aria-label': 'Fruit', multiple: multiple.value },
              {
                default: () =>
                  h(GhostListboxOption, { value: 'a' }, { default: () => 'A' }),
              },
            )
        },
      }),
    )
    attached.push(wrapper)
    multiple.value = true
    await nextTick()
    expect(warnedWith('GHOST034')).toBe(true)
    expect(
      wrapper.find('[role="listbox"]').attributes('aria-multiselectable'),
    ).toBeUndefined()
  })
})

describe('GhostListbox consumer listeners', () => {
  it('runs option keydown / click first and skips handling on preventDefault', async () => {
    const onKeydown = vi.fn((event: KeyboardEvent) => {
      if (event.key === 'Enter') event.preventDefault()
    })
    const onClick = vi.fn((event: MouseEvent) => {
      event.preventDefault()
    })
    const { option, emits } = mountListbox(
      {},
      { optionAttrs: { onKeydown, onClick } },
    )
    await nextTick()
    option('banana').focus()
    key(option('banana'), 'Enter')
    click(option('banana'))
    expect(onKeydown).toHaveBeenCalled()
    expect(onClick).toHaveBeenCalled()
    expect(emits).toEqual([])
  })

  it('runs root keydown first and skips handling on preventDefault', async () => {
    const onKeydown = vi.fn((event: KeyboardEvent) => {
      if (event.key === 'j') event.preventDefault()
    })
    const { option } = mountListbox({}, { rootAttrs: { onKeydown } })
    await nextTick()
    option('apple').focus()
    key(option('apple'), 'j')
    expect(onKeydown).toHaveBeenCalledOnce()
    expect(document.activeElement).toBe(option('apple'))
  })
})

describe('GhostListbox exposed methods', () => {
  it('focusOption moves focus and the tab stop without selecting', async () => {
    const items = FRUIT.map((item) => ({
      ...item,
      disabled: item.value === 'date',
    }))
    const { exposed, option, listbox, emits } = mountListbox(
      { selectionFollowsFocus: true },
      { items },
    )
    await nextTick()
    expect(exposed().focusOption('cherry')).toBe(true)
    await nextTick()
    expect(document.activeElement).toBe(option('cherry'))
    await nextTick()
    expect(tabStops(listbox()).map((n) => n.dataset['value'])).toEqual([
      'cherry',
    ])
    expect(emits).toEqual([])
    expect(exposed().focusOption('date')).toBe(false)
    expect(exposed().focusOption('missing')).toBe(false)
  })

  it('blur() releases focus from the active option', async () => {
    const { exposed, option } = mountListbox({ defaultValue: 'date' })
    await nextTick()
    exposed().focus()
    expect(document.activeElement).toBe(option('date'))
    exposed().blur()
    expect(document.activeElement).toBe(document.body)
  })

  it('focus() focuses the current tab stop', async () => {
    const { exposed, option } = mountListbox({ defaultValue: 'date' })
    await nextTick()
    exposed().focus()
    expect(document.activeElement).toBe(option('date'))
  })
})

describe('GhostListbox focus recovery', () => {
  it('moves focus off an option that becomes disabled while focused', async () => {
    const { items, option, listbox } = mountListbox({ defaultValue: 'apple' })
    await nextTick()
    option('cherry').focus()
    await nextTick()
    items.value = FRUIT.map((item) => ({
      ...item,
      disabled: item.value === 'cherry',
    }))
    await nextTick()
    await nextTick()
    expect(option('cherry').getAttribute('aria-disabled')).toBe('true')
    // The entry rule makes the selected option the stop, and focus follows.
    expect(document.activeElement).toBe(option('apple'))
    expect(tabStops(listbox())).toEqual([option('apple')])
  })

  it('moves focus to the root when the focused option is the last enabled one', async () => {
    const items = [{ value: 'solo', label: 'Solo' }]
    const harness = mountListbox({}, { items })
    await nextTick()
    harness.option('solo').focus()
    harness.items.value = [{ value: 'solo', label: 'Solo', disabled: true }]
    await nextTick()
    await nextTick()
    expect(document.activeElement).toBe(harness.listbox())
    expect(tabStops(harness.listbox())).toEqual([harness.listbox()])
  })

  it('moves focus to the root when the listbox becomes disabled', async () => {
    const disabled = ref(false)
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostListbox,
              { 'aria-label': 'Fruit', disabled: disabled.value },
              {
                default: () =>
                  FRUIT.map((item) =>
                    h(
                      GhostListboxOption,
                      { key: item.value, value: item.value },
                      { default: () => item.label },
                    ),
                  ),
              },
            )
        },
      }),
      { attachTo: document.body },
    )
    attached.push(wrapper)
    await nextTick()
    const banana = wrapper.find('[data-value="banana"]').element as HTMLElement
    banana.focus()
    disabled.value = true
    await nextTick()
    await nextTick()
    const root = wrapper.find('[role="listbox"]').element
    expect(document.activeElement).toBe(root)
    expect(root.getAttribute('tabindex')).toBe('0')
  })

  it('leaves focus alone when an option it is not on becomes disabled', async () => {
    const { items, option } = mountListbox()
    await nextTick()
    option('banana').focus()
    items.value = FRUIT.map((item) => ({
      ...item,
      disabled: item.value === 'date',
    }))
    await nextTick()
    await nextTick()
    expect(document.activeElement).toBe(option('banana'))
  })

  it('moves focus to the next option when the focused option is removed', async () => {
    const { items, option, listbox } = mountListbox()
    await nextTick()
    option('banana').focus()
    items.value = items.value.filter((item) => item.value !== 'banana')
    await nextTick()
    await nextTick()
    expect(document.activeElement).toBe(option('cherry'))
    await nextTick()
    expect(tabStops(listbox()).map((n) => n.dataset['value'])).toEqual([
      'cherry',
    ])
  })

  it('recovers after a bulk removal and falls back to the previous option', async () => {
    const { items, option, emits } = mountListbox({ multiple: true })
    await nextTick()
    option('date').focus()
    items.value = items.value.filter(
      (item) => !['cherry', 'date', 'elder'].includes(item.value),
    )
    await nextTick()
    await nextTick()
    expect(document.activeElement).toBe(option('banana'))
    expect(emits).toEqual([])
  })

  describe('anchored removal rule', () => {
    const A = { value: 'a', label: 'A' }
    const B = { value: 'b', label: 'B' }
    const C = { value: 'c', label: 'C' }
    const D = { value: 'd', label: 'D' }

    async function removeFocusedB(before: Item[], after: Item[]) {
      const harness = mountListbox({}, { items: before })
      await nextTick()
      harness.option('b').focus()
      expect(document.activeElement).toBe(harness.option('b'))
      harness.items.value = after
      // Update, recovery after it, then the re-render of the new tab stop.
      await nextTick()
      await nextTick()
      await nextTick()
      return harness
    }

    it('remove + insert at the slot: [a, b*, d] -> [a, c, d] lands on c', async () => {
      const { option, listbox } = await removeFocusedB([A, B, D], [A, C, D])
      expect(document.activeElement).toBe(option('c'))
      expect(tabStops(listbox())).toEqual([option('c')])
    })

    it('remove + reorder: [a, b*, c] -> [c, a] lands on the old successor c', async () => {
      const { option, listbox } = await removeFocusedB([A, B, C], [C, A])
      expect(document.activeElement).toBe(option('c'))
      expect(tabStops(listbox())).toEqual([option('c')])
    })

    it('remove last + append: [a, b*] -> [a, c] lands on the new c after a', async () => {
      const { option, listbox } = await removeFocusedB([A, B], [A, C])
      expect(document.activeElement).toBe(option('c'))
      expect(tabStops(listbox())).toEqual([option('c')])
    })

    it('skips a disabled insertion at the slot and lands on the old successor', async () => {
      const { option } = await removeFocusedB(
        [A, B, D],
        [A, { ...C, disabled: true }, D],
      )
      expect(document.activeElement).toBe(option('d'))
    })

    it('ignores a new option that is not directly before the successor', async () => {
      // [a, b*, d] -> [c, a, d]: c is new but a separates it from d.
      const { option } = await removeFocusedB([A, B, D], [C, A, D])
      expect(document.activeElement).toBe(option('d'))
    })
  })

  describe('options that move to another row', () => {
    const [A, B, C, D] = ['a', 'b', 'c', 'd'].map((value) => ({
      value,
      label: value.toUpperCase(),
    })) as [Item, Item, Item, Item]

    /** Focuses `value`, then renders `after` with options keyed by `keyOf`. */
    async function shift(
      value: string,
      after: Item[],
      keyOf: (item: Item, index: number, updated: boolean) => string | number,
    ) {
      const items = ref<Item[]>([A, B, C])
      const updated = ref(false)
      const wrapper = mount(
        defineComponent({
          setup: () => () =>
            h(
              GhostListbox,
              { 'aria-label': 'Letters' },
              {
                default: () =>
                  items.value.map((item, index) =>
                    h(
                      GhostListboxOption,
                      { ...item, key: keyOf(item, index, updated.value) },
                      { default: () => item.label },
                    ),
                  ),
              },
            ),
        }),
        { attachTo: document.body },
      )
      attached.push(wrapper)
      await flushTicks()
      wrapper.get<HTMLElement>(`[data-value="${value}"]`).element.focus()
      items.value = after
      updated.value = true
      await flushTicks()
      return {
        focused: document.activeElement?.getAttribute('data-value'),
        stops: tabStops(wrapper.get<HTMLElement>('[role="listbox"]').element),
      }
    }

    const byIndex = (_item: Item, index: number) => index

    it.each<[string, Item[]]>([
      ['c', [C, A]],
      ['c', [C]],
      ['c', [C, A, B]],
      ['a', [D, A]],
      ['a', [B, C, A]],
    ])('index keys: focus stays on %s', async (value, after) => {
      const { focused, stops } = await shift(value, after, byIndex)
      expect(focused).toBe(value)
      expect(stops).toEqual([document.activeElement])
      // Two rows held the value during the update, but not after it.
      expect(warnedWith('GHOST031')).toBe(false)
    })

    it('stays on the same option when every option gets a new key', async () => {
      const { focused } = await shift(
        'b',
        [A, B, C],
        (item, _index, updated) => `${item.value}-${String(updated)}`,
      )
      expect(focused).toBe('b')
    })

    it('still warns when an update leaves two options with one value', async () => {
      await shift('a', [A, B, B], byIndex)
      expect(warnedWith('GHOST031')).toBe(true)
    })
  })

  it('moves only the tab stop when focus was elsewhere', async () => {
    const { items, option, listbox, exposed } = mountListbox()
    await nextTick()
    exposed().focusOption('banana')
    option('banana').blur()
    items.value = items.value.filter((item) => item.value !== 'banana')
    await nextTick()
    await nextTick()
    expect(document.activeElement).toBe(document.body)
    await nextTick()
    expect(tabStops(listbox()).map((n) => n.dataset['value'])).toEqual([
      'cherry',
    ])
  })

  it('keeps removed values in the model without emitting', async () => {
    const { items, listbox, emits } = mountListbox(
      { multiple: true },
      { controlled: true, initial: ['banana'] },
    )
    await nextTick()
    items.value = items.value.filter((item) => item.value !== 'banana')
    await nextTick()
    items.value = FRUIT
    await nextTick()
    expect(emits).toEqual([])
    expect(selectedValues(listbox())).toEqual(['banana'])
  })
})

describe('GhostListbox groups and diagnostics', () => {
  it('labels a group with its label id and warns about a missing label', async () => {
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostListbox,
              { 'aria-label': 'Views' },
              {
                default: () => [
                  h(GhostListboxGroup, null, {
                    default: () => [
                      h(GhostListboxLabel, null, { default: () => 'Mine' }),
                      h(
                        GhostListboxOption,
                        { value: 'a' },
                        { default: () => 'A' },
                      ),
                    ],
                  }),
                  h(GhostListboxGroup, null, {
                    default: () =>
                      h(
                        GhostListboxOption,
                        { value: 'b' },
                        { default: () => 'B' },
                      ),
                  }),
                ],
              },
            )
        },
      }),
    )
    attached.push(wrapper)
    await nextTick()
    const [first] = wrapper.findAll('[role="group"]')
    const label = wrapper.find('[data-part="label"]')
    expect(first?.attributes('aria-labelledby')).toBe(label.attributes('id'))
    expect(warnedWith('GHOST032')).toBe(true)
  })

  it('keeps its role, part, and label reference over fallthrough attributes', async () => {
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostListbox,
              { 'aria-label': 'Views' },
              {
                default: () => [
                  h(
                    GhostListboxGroup,
                    {
                      role: 'presentation',
                      'data-part': 'section',
                      class: 'mine',
                      style: { color: 'red' },
                      id: 'own-group',
                      'data-testid': 'g',
                    },
                    {
                      default: () => [
                        h(GhostListboxLabel, null, { default: () => 'Mine' }),
                        h(
                          GhostListboxOption,
                          { value: 'a' },
                          { default: () => 'A' },
                        ),
                      ],
                    },
                  ),
                  h(
                    GhostListboxGroup,
                    { 'aria-labelledby': 'outside', 'data-testid': 'h' },
                    {
                      default: () => [
                        h(GhostListboxLabel, null, { default: () => 'B' }),
                        h(
                          GhostListboxOption,
                          { value: 'b' },
                          { default: () => 'B' },
                        ),
                      ],
                    },
                  ),
                ],
              },
            )
        },
      }),
    )
    attached.push(wrapper)
    await nextTick()
    const group = wrapper.find('[data-testid="g"]')
    expect(group.attributes('role')).toBe('group')
    expect(group.attributes('data-part')).toBe('group')
    expect(group.attributes('id')).toBe('own-group')
    expect(group.classes()).toEqual(
      expect.arrayContaining(['ghost-listbox-group', 'mine']),
    )
    expect(group.attributes('style')).toContain('color: red')
    const label = group.find('[data-part="label"]')
    expect(group.attributes('aria-labelledby')).toBe(label.attributes('id'))
    // A consumer name still replaces the generated reference.
    expect(
      wrapper.find('[data-testid="h"]').attributes('aria-labelledby'),
    ).toBe('outside')
  })

  it('keeps the label part and id over fallthrough attributes', async () => {
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostListbox,
              { 'aria-label': 'Views' },
              {
                default: () => [
                  h(GhostListboxGroup, null, {
                    default: () => [
                      h(
                        GhostListboxLabel,
                        {
                          'data-part': 'heading',
                          class: 'mine',
                          style: { color: 'red' },
                          'data-testid': 'label',
                        },
                        { default: () => 'Mine' },
                      ),
                      h(
                        GhostListboxOption,
                        { value: 'a' },
                        { default: () => 'A' },
                      ),
                    ],
                  }),
                  h(
                    GhostListboxGroup,
                    { 'data-testid': 'custom' },
                    {
                      default: () => [
                        h(
                          GhostListboxLabel,
                          { id: 'custom-label' },
                          { default: () => 'Custom' },
                        ),
                        h(
                          GhostListboxOption,
                          { value: 'b' },
                          { default: () => 'B' },
                        ),
                      ],
                    },
                  ),
                ],
              },
            )
        },
      }),
    )
    attached.push(wrapper)
    await nextTick()
    const label = wrapper.find('[data-testid="label"]')
    expect(label.attributes('data-part')).toBe('label')
    expect(label.classes()).toEqual(
      expect.arrayContaining(['ghost-listbox-label', 'mine']),
    )
    expect(label.attributes('style')).toContain('color: red')
    const group = wrapper.find('[role="group"]')
    expect(group.attributes('aria-labelledby')).toBe(label.attributes('id'))
    // A consumer id stays the label's id and the group's reference.
    expect(
      wrapper.find('[data-testid="custom"]').attributes('aria-labelledby'),
    ).toBe('custom-label')
    expect(wrapper.find('#custom-label').attributes('data-part')).toBe('label')
  })

  it('warns about groups in a list root and duplicate option values', () => {
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostListbox,
              { 'aria-label': 'Views', as: 'ul' },
              {
                default: () => [
                  h(
                    GhostListboxGroup,
                    { 'aria-label': 'G' },
                    {
                      default: () => [
                        h(
                          GhostListboxOption,
                          { value: 'a', as: 'li' },
                          { default: () => 'A' },
                        ),
                        h(
                          GhostListboxOption,
                          { value: 'a', as: 'li' },
                          { default: () => 'A2' },
                        ),
                      ],
                    },
                  ),
                ],
              },
            )
        },
      }),
    )
    attached.push(wrapper)
    expect(warnedWith('GHOST033')).toBe(true)
    expect(warnedWith('GHOST031')).toBe(true)
    const duplicates = wrapper.findAll('[data-value="a"]')
    expect(duplicates[1]?.attributes('aria-disabled')).toBe('true')
  })
})

describe('GhostListbox in a context menu', () => {
  const ContextMenuHost = defineComponent({
    props: {
      multiple: { type: Boolean, default: false },
      focusTarget: {
        type: String as PropType<'self' | 'descendant'>,
        default: 'descendant',
      },
      triggerDisabled: { type: Boolean, default: false },
      listboxDisabled: { type: Boolean, default: false },
      items: { type: Array as PropType<Item[]>, default: () => FRUIT },
      initial: { type: null, default: undefined },
    },
    emits: ['update', 'remove'],
    setup(props, { emit }) {
      const model = ref<unknown>(props.initial)
      return () =>
        h(GhostContextMenu, null, {
          default: () => [
            h(
              GhostContextMenuTrigger,
              {
                as: 'div',
                focusTarget: props.focusTarget,
                disabled: props.triggerDisabled,
              },
              {
                default: () =>
                  h(
                    GhostListbox,
                    {
                      'aria-label': 'Inbox',
                      multiple: props.multiple,
                      disabled: props.listboxDisabled,
                      modelValue: model.value as string,
                      'onUpdate:modelValue': (value: unknown) => {
                        model.value = value
                        emit('update', value)
                      },
                    },
                    {
                      default: () =>
                        props.items.map((item) =>
                          h(
                            GhostListboxOption,
                            {
                              key: item.value,
                              value: item.value,
                              disabled: item.disabled ?? false,
                            },
                            { default: () => item.label },
                          ),
                        ),
                    },
                  ),
              },
            ),
            h(
              GhostContextMenuContent,
              { portal: false },
              {
                default: () =>
                  h(
                    GhostContextMenuItem,
                    {
                      onSelect: () => {
                        emit('remove')
                      },
                    },
                    { default: () => 'Delete' },
                  ),
              },
            ),
          ],
        })
    },
  })

  function contextmenu(target: HTMLElement): MouseEvent {
    const event = new MouseEvent('contextmenu', {
      bubbles: true,
      cancelable: true,
      button: 2,
      clientX: 10,
      clientY: 10,
    })
    target.dispatchEvent(event)
    return event
  }

  it('renders a passive wrapper and replaces the selection with an unselected option', async () => {
    const wrapper = mount(ContextMenuHost, {
      props: { multiple: true, initial: ['apple', 'banana'] },
      attachTo: document.body,
    })
    attached.push(wrapper)
    await nextTick()
    const trigger = wrapper.find('[data-part="trigger"]')
    expect(trigger.attributes('tabindex')).toBeUndefined()
    expect(trigger.attributes('aria-haspopup')).toBeUndefined()
    const date = wrapper.find('[data-value="date"]').element as HTMLElement
    const event = contextmenu(date)
    expect(event.defaultPrevented).toBe(true)
    expect(wrapper.emitted('update')).toEqual([[['date']]])
    expect(
      document.activeElement === date || wrapper.find('[role="menu"]').exists(),
    ).toBe(true)
    await nextTick()
    expect(wrapper.find('[role="menu"]').exists()).toBe(true)
  })

  it('keeps the selection when the option is already selected', async () => {
    const wrapper = mount(ContextMenuHost, {
      props: { multiple: true, initial: ['apple', 'banana'] },
      attachTo: document.body,
    })
    attached.push(wrapper)
    await nextTick()
    contextmenu(wrapper.find('[data-value="banana"]').element as HTMLElement)
    expect(wrapper.emitted('update')).toBeUndefined()
  })

  it('opens from Shift+F10 on the focused option', async () => {
    const wrapper = mount(ContextMenuHost, {
      props: { initial: 'apple' },
      attachTo: document.body,
    })
    attached.push(wrapper)
    await nextTick()
    const cherry = wrapper.find('[data-value="cherry"]').element as HTMLElement
    cherry.focus()
    const event = key(cherry, 'F10', { shiftKey: true })
    expect(event.defaultPrevented).toBe(true)
    expect(wrapper.emitted('update')).toEqual([['cherry']])
    await nextTick()
    expect(wrapper.find('[role="menu"]').exists()).toBe(true)
  })

  it('vetoes disabled options and a disabled trigger leaves the selection alone', async () => {
    const items = FRUIT.map((item) => ({
      ...item,
      disabled: item.value === 'date',
    }))
    const wrapper = mount(ContextMenuHost, {
      props: { items, initial: 'apple' },
      attachTo: document.body,
    })
    attached.push(wrapper)
    await nextTick()
    const event = contextmenu(
      wrapper.find('[data-value="date"]').element as HTMLElement,
    )
    expect(event.defaultPrevented).toBe(false)
    const padding = contextmenu(
      wrapper.find('[role="listbox"]').element as HTMLElement,
    )
    expect(padding.defaultPrevented).toBe(false)
    await wrapper.setProps({ triggerDisabled: true })
    contextmenu(wrapper.find('[data-value="banana"]').element as HTMLElement)
    expect(wrapper.emitted('update')).toBeUndefined()
    await nextTick()
    expect(wrapper.find('[role="menu"]').exists()).toBe(false)
  })

  it('does not restore focus to an option disabled while the menu was open', async () => {
    const wrapper = mount(ContextMenuHost, {
      props: { initial: 'apple' },
      attachTo: document.body,
    })
    attached.push(wrapper)
    await nextTick()
    const cherry = wrapper.find('[data-value="cherry"]').element as HTMLElement
    cherry.focus()
    key(cherry, 'F10', { shiftKey: true })
    await nextTick()
    await nextTick()
    expect(wrapper.find('[role="menu"]').exists()).toBe(true)
    await wrapper.setProps({
      items: FRUIT.map((item) => ({
        ...item,
        disabled: item.value === 'cherry',
      })),
    })
    const item = wrapper.find('[role="menuitem"]').element as HTMLElement
    item.focus()
    key(item, 'Escape')
    await flushTicks()
    expect(wrapper.find('[role="menu"]').exists()).toBe(false)
    expect(document.activeElement).not.toBe(cherry)
    // The listbox's current tab stop: the first enabled option after cherry
    // stopped being eligible (the selection moved to cherry on open).
    const active = document.activeElement as HTMLElement
    expect(active.getAttribute('role')).toBe('option')
    expect(active.getAttribute('aria-disabled')).toBeNull()
    expect(active.getAttribute('tabindex')).toBe('0')
  })

  it('restores focus to the root when the listbox was disabled while the menu was open', async () => {
    const wrapper = mount(ContextMenuHost, {
      props: { initial: 'apple' },
      attachTo: document.body,
    })
    attached.push(wrapper)
    await nextTick()
    contextmenu(wrapper.find('[data-value="banana"]').element as HTMLElement)
    await nextTick()
    await nextTick()
    await wrapper.setProps({ listboxDisabled: true })
    const item = wrapper.find('[role="menuitem"]').element as HTMLElement
    item.focus()
    key(item, 'Escape')
    await flushTicks()
    expect(document.activeElement).toBe(
      wrapper.find('[role="listbox"]').element,
    )
  })

  it('restores focus when a pointer down on a disabled option dismisses the menu', async () => {
    const items = FRUIT.map((item) => ({
      ...item,
      disabled: item.value === 'date',
    }))
    const wrapper = mount(ContextMenuHost, {
      props: { items, initial: 'apple' },
      attachTo: document.body,
    })
    attached.push(wrapper)
    await nextTick()
    const banana = wrapper.find('[data-value="banana"]').element as HTMLElement
    contextmenu(banana)
    await flushTicks()
    expect(wrapper.find('[role="menu"]').exists()).toBe(true)
    ;(wrapper.find('[role="menuitem"]').element as HTMLElement).focus()
    const date = wrapper.find('[data-value="date"]').element as HTMLElement
    date.dispatchEvent(
      new PointerEvent('pointerdown', {
        bubbles: true,
        cancelable: true,
        button: 0,
        pointerType: 'mouse',
      }),
    )
    const mousedown = new MouseEvent('mousedown', {
      bubbles: true,
      cancelable: true,
    })
    date.dispatchEvent(mousedown)
    expect(mousedown.defaultPrevented).toBe(true)
    await flushTicks()
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(wrapper.find('[role="menu"]').exists()).toBe(false)
    expect(document.activeElement).toBe(banana)
  })

  it('warns inside a self-focused trigger', () => {
    const wrapper = mount(ContextMenuHost, {
      props: { focusTarget: 'self' },
    })
    attached.push(wrapper)
    expect(warnedWith('GHOST038')).toBe(true)
  })
})
