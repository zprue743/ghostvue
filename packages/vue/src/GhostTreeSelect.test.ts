import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  createSSRApp,
  defineComponent,
  h,
  nextTick,
  reactive,
  ref,
  type VNodeChild,
} from 'vue'
import { renderToString } from 'vue/server-renderer'

import { waitForFormResetDeferral } from './form-reset'
import type {
  GhostTreeSelectExposed,
  GhostTreeSelectItem,
  GhostTreeSelectItemSlotProps,
  GhostTreeSelectValueSlotProps,
} from './ghost-tree-select'
import GhostField from './GhostField.vue'
import GhostFieldControl from './GhostFieldControl.vue'
import GhostFieldLabel from './GhostFieldLabel.vue'
import GhostTreeSelect from './GhostTreeSelect.vue'
import GhostTreeSelectContent from './GhostTreeSelectContent.vue'
import GhostTreeSelectTrigger from './GhostTreeSelectTrigger.vue'
import GhostTreeSelectValue from './GhostTreeSelectValue.vue'

const places = (): GhostTreeSelectItem[] => [
  {
    value: 'europe',
    label: 'Europe',
    children: [
      {
        value: 'france',
        label: 'France',
        children: [
          { value: 'lyon', label: 'Lyon' },
          { value: 'nice', label: 'Nice' },
        ],
      },
      {
        value: 'norway',
        label: 'Norway',
        children: [{ value: 'oslo', label: 'Oslo' }],
      },
    ],
  },
  {
    value: 'africa',
    label: 'Africa',
    children: [{ value: 'nairobi', label: 'Nairobi' }],
  },
  { value: 'online', label: 'Online' },
]

type Attrs = Record<string, unknown>

/** One field whose root props can change through `state`. */
function mountField(
  initial: Attrs = {},
  options: {
    trigger?: Attrs
    content?: Attrs
    slots?: Record<string, (props: never) => VNodeChild>
  } = {},
) {
  const state = reactive<Attrs>({ items: places(), ...initial })
  const events: [string, unknown][] = []
  const listen = (name: string) => (payload: unknown) => {
    events.push([name, payload])
  }
  const root = ref<GhostTreeSelectExposed | null>(null)
  const wrapper = mount(
    defineComponent({
      setup: () => () =>
        h(
          GhostTreeSelect,
          {
            ref: root,
            'onUpdate:modelValue': listen('value'),
            'onUpdate:open': listen('open'),
            'onUpdate:expanded': listen('expanded'),
            'onUpdate:search': listen('search'),
            onToggle: listen('toggle'),
            ...(state as { items: GhostTreeSelectItem[] }),
          },
          {
            default: () => [
              h(
                GhostTreeSelectTrigger,
                { 'aria-label': 'Place', ...options.trigger },
                () => h(GhostTreeSelectValue),
              ),
              h(GhostTreeSelectContent, options.content),
            ],
            ...options.slots,
          },
        ),
    }),
    { attachTo: document.body },
  )
  const get = (selector: string) => {
    const element = document.querySelector<HTMLElement>(selector)
    if (!element) throw new Error(`${selector} is not rendered`)
    return element
  }
  const trigger = () => get('[role="combobox"]')
  const open = async () => {
    trigger().click()
    await settle()
  }
  const type = async (text: string) => {
    const input = get('[data-part="search"]') as HTMLInputElement
    input.focus()
    input.value = text
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await nextTick()
  }
  const row = (value: string) =>
    get(`[data-ghost-tree-value="${value}"] > [data-part="trigger"]`)
  const mark = (value: string) =>
    get(
      `[data-ghost-tree-value="${value}"] > [data-part="trigger"] > [data-part="toggle"]`,
    )
  return { state, events, root, wrapper, get, trigger, open, type, row, mark }
}

/** Long enough for Floating UI and for the focus that follows it. */
async function settle(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 20))
}

/** Visible items from top to bottom, with `+` for closed and `-` for open. */
const shown = () =>
  [...document.querySelectorAll<HTMLElement>('[role="treeitem"]')].map(
    (item) => {
      const expanded = item.getAttribute('aria-expanded')
      const sign = expanded === null ? '' : expanded === 'true' ? '-' : '+'
      return `${sign}${item.dataset['ghostTreeValue'] ?? ''}`
    },
  )
const focused = () => {
  const active = document.activeElement as HTMLElement | null
  return (
    active?.dataset['ghostTreeValue'] ??
    active?.dataset['part'] ??
    active?.tagName
  )
}
function press(key: string, init: KeyboardEventInit = {}): KeyboardEvent {
  const event = new KeyboardEvent('keydown', {
    key,
    bubbles: true,
    cancelable: true,
    ...init,
  })
  document.activeElement?.dispatchEvent(event)
  return event
}
const only = (events: [string, unknown][], name: string) =>
  events.filter(([event]) => event === name).map(([, payload]) => payload)

afterEach(() => {
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

describe('GhostTreeSelect', () => {
  it('shows the label of the choice, else the placeholder', async () => {
    const { state, get } = mountField({ placeholder: 'Choose' })
    const value = get('[data-part="value"]')
    expect(value.textContent).toBe('Choose')
    expect(value.dataset['placeholder']).toBe('')
    state['modelValue'] = 'lyon'
    await nextTick()
    expect(value.textContent).toBe('Lyon')
    expect(value.dataset['state']).toBe('checked')
    expect(value.dataset['placeholder']).toBeUndefined()
    // A later `undefined` clears, as in GhostSelect.
    state['modelValue'] = undefined
    await nextTick()
    expect(value.textContent).toBe('Choose')
  })

  it('is a combobox that opens a dialog', async () => {
    const field = mountField({ required: true, invalid: true, name: 'place' })
    const trigger = field.trigger()
    expect(trigger.tagName).toBe('BUTTON')
    expect(trigger.getAttribute('type')).toBe('button')
    expect(trigger.getAttribute('aria-haspopup')).toBe('dialog')
    expect(trigger.getAttribute('aria-expanded')).toBe('false')
    expect(trigger.getAttribute('aria-required')).toBe('true')
    expect(trigger.getAttribute('aria-invalid')).toBe('true')
    await field.open()
    const content = field.get('[role="dialog"]')
    expect(trigger.getAttribute('aria-expanded')).toBe('true')
    expect(trigger.getAttribute('aria-controls')).toBe(content.id)
    expect(content.getAttribute('aria-label')).toBe('Place')
    expect(content.hasAttribute('aria-modal')).toBe(false)
    const search = field.get('[data-part="search"]')
    expect(search.getAttribute('aria-label')).toBe('Search')
    const tree = field.get('[role="tree"]')
    expect(search.getAttribute('aria-controls')).toBe(tree.id)
    expect(tree.getAttribute('aria-label')).toBe('Options')
    expect(focused()).toBe('search')
  })

  it.each([
    [
      { 'aria-label': undefined, 'aria-labelledby': 'x' },
      {},
      'aria-labelledby',
      'x',
    ],
    [{}, { 'aria-label': 'Places' }, 'aria-label', 'Places'],
  ])('names the dialog: %j %j', async (trigger, content, name, expected) => {
    const field = mountField({}, { trigger, content })
    await field.open()
    expect(field.get('[role="dialog"]').getAttribute(name)).toBe(expected)
  })

  it('takes state and label from a GhostField', async () => {
    mount(
      () =>
        h(GhostField, { required: true, invalid: true }, () => [
          h(GhostFieldLabel, null, () => 'Place'),
          h(GhostFieldControl, null, {
            default: (control: Attrs) =>
              h(GhostTreeSelect, { items: places() }, () => [
                h(GhostTreeSelectTrigger, control),
                h(GhostTreeSelectContent),
              ]),
          }),
        ]),
      { attachTo: document.body },
    )
    const label = document.querySelector('label')
    const trigger = document.querySelector<HTMLElement>('[role="combobox"]')
    expect(trigger?.id).toBe(label?.htmlFor)
    expect(trigger?.getAttribute('aria-required')).toBe('true')
    expect(trigger?.getAttribute('aria-invalid')).toBe('true')
    expect(trigger?.hasAttribute('invalid')).toBe(false)
    trigger?.click()
    await settle()
    expect(
      document
        .querySelector('[role="dialog"]')
        ?.getAttribute('aria-labelledby'),
    ).toBe(label?.id)
  })

  it('reveals the choice when it opens and keeps the branches for next time', async () => {
    const field = mountField({
      defaultValue: 'lyon',
      defaultExpanded: ['africa'],
      searchable: false,
    })
    await field.open()
    expect(only(field.events, 'expanded')).toEqual([
      ['africa', 'france', 'europe'],
    ])
    expect(only(field.events, 'toggle')).toEqual([])
    expect(shown()).toEqual([
      '-europe',
      '-france',
      'lyon',
      'nice',
      '+norway',
      '-africa',
      'nairobi',
      'online',
    ])
    expect(focused()).toBe('lyon')
    press('Escape')
    await settle()
    expect(document.querySelector('[role="dialog"]')).toBeNull()
    expect(focused()).toBe('trigger')
    expect(only(field.events, 'value')).toEqual([])
    await field.open()
    expect(shown()).toHaveLength(8)
    expect(only(field.events, 'expanded')).toHaveLength(1)
  })

  it('chooses with a press or Enter, closes, and emits once per new choice', async () => {
    const field = mountField()
    await field.open()
    field.row('europe').click()
    await settle()
    expect(field.events).toEqual([
      ['open', true],
      ['value', 'europe'],
      ['open', false],
    ])
    expect(focused()).toBe('trigger')
    await field.open()
    press('ArrowDown')
    expect(focused()).toBe('europe')
    press('Enter')
    await settle()
    expect(only(field.events, 'value')).toEqual(['europe'])
    expect(field.trigger().getAttribute('aria-expanded')).toBe('false')
  })

  it('opens a branch from its mark without choosing it', async () => {
    const field = mountField()
    await field.open()
    field.mark('europe').click()
    await nextTick()
    expect(shown()).toEqual([
      '-europe',
      '+france',
      '+norway',
      '+africa',
      'online',
    ])
    expect(only(field.events, 'expanded')).toEqual([['europe']])
    expect(only(field.events, 'toggle')).toEqual([
      { value: 'europe', expanded: true },
    ])
    expect(only(field.events, 'value')).toEqual([])
  })

  it('keeps disabled items out of reach', async () => {
    const field = mountField({
      items: [
        {
          value: 'a',
          label: 'A',
          disabled: true,
          children: [{ value: 'b', label: 'B' }],
        },
        { value: 'c', label: 'C' },
      ],
      searchable: false,
    })
    await field.open()
    expect(focused()).toBe('c')
    field.row('a').click()
    field.mark('a').click()
    await nextTick()
    expect(shown()).toEqual(['+a', 'c'])
    expect(only(field.events, 'value')).toEqual([])
    field.state['expanded'] = ['a']
    await nextTick()
    field.row('b').click()
    expect(only(field.events, 'value')).toEqual(['b'])
  })

  it('never commits a branch with leafOnly', async () => {
    const field = mountField({ leafOnly: true, searchable: false })
    await field.open()
    press('Enter')
    await nextTick()
    expect(shown().slice(0, 3)).toEqual(['-europe', '+france', '+norway'])
    press(' ')
    await nextTick()
    expect(shown()[0]).toBe('+europe')
    field.row('africa').click()
    await nextTick()
    expect(shown()).toContain('nairobi')
    expect(only(field.events, 'value')).toEqual([])
    field.row('nairobi').click()
    expect(only(field.events, 'value')).toEqual(['nairobi'])
  })

  describe('search', () => {
    it('shows matches with their ancestors and leaves expanded alone', async () => {
      const field = mountField({ defaultExpanded: ['africa'] })
      await field.open()
      await field.type('ni')
      expect(shown()).toEqual(['-europe', '-france', 'nice'])
      expect(field.get('[role="status"]').textContent).toBe('1 match')
      expect(field.get('[data-ghost-tree-value="nice"]').dataset['match']).toBe(
        '',
      )
      expect(
        field.get('[data-ghost-tree-value="france"]').dataset['match'],
      ).toBeUndefined()

      field.mark('france').click()
      await nextTick()
      expect(shown()).toEqual(['-europe', '+france'])
      // The next change of the text resets that.
      await field.type('nic')
      expect(shown()).toEqual(['-europe', '-france', 'nice'])
      await field.type('')
      expect(shown()).toEqual(['+europe', '-africa', 'nairobi', 'online'])
      expect(only(field.events, 'expanded')).toEqual([])
      expect(only(field.events, 'toggle')).toEqual([
        { value: 'france', expanded: false },
      ])
    })

    it('leads from a found branch to all its children', async () => {
      const field = mountField({ leafOnly: true })
      await field.open()
      await field.type('euro')
      expect(shown()).toEqual(['+europe'])
      press('Enter')
      expect(focused()).toBe('europe')
      press('ArrowRight')
      await nextTick()
      expect(shown()).toEqual(['-europe', '+france', '+norway'])
      press('ArrowRight')
      expect(focused()).toBe('france')
      press('Enter')
      await nextTick()
      expect(shown()).toEqual(['-europe', '-france', 'lyon', 'nice', '+norway'])
      expect(only(field.events, 'value')).toEqual([])
    })

    it('moves from the field to the first enabled match', async () => {
      const field = mountField({
        items: [
          {
            value: 'a',
            label: 'Group',
            children: [
              { value: 'b', label: 'Paper one', disabled: true },
              { value: 'c', label: 'Paper two' },
            ],
          },
        ],
      })
      await field.open()
      // Without a query, Enter does nothing, also not in an owning form.
      expect(press('Enter').defaultPrevented).toBe(true)
      expect(focused()).toBe('search')
      await field.type('paper')
      expect(press('Enter', { isComposing: true }).defaultPrevented).toBe(false)
      expect(focused()).toBe('search')
      press('ArrowDown')
      expect(focused()).toBe('c')
    })

    it('clears the text on every way out', async () => {
      const field = mountField()
      await field.open()
      await field.type('oslo')
      press('Escape')
      await settle()
      expect(focused()).toBe('trigger')
      expect(only(field.events, 'search')).toEqual(['oslo', ''])
      await field.open()
      expect(shown()).toEqual(['+europe', '+africa', 'online'])
    })

    it('waits for the results of a server search', async () => {
      const field = mountField({ filter: () => true })
      await field.open()
      field.state['loading'] = true
      await field.type('o')
      // Not the whole tree with every branch open.
      expect(shown()).toEqual(['+europe', '+africa', 'online'])
      expect(field.get('[data-part="loading"]').textContent).toContain(
        'Loading',
      )
      field.state['items'] = [
        {
          value: 'europe',
          label: 'Europe',
          children: [{ value: 'oslo', label: 'Oslo' }],
        },
      ]
      field.state['loading'] = false
      await nextTick()
      expect(shown()).toEqual(['-europe', 'oslo'])
      expect(field.get('[role="status"]').textContent).toBe('2 matches')
    })

    it('uses the typed filter and says when nothing matches', async () => {
      const filter = vi.fn(
        (item: GhostTreeSelectItem, query: string) => item.value === query,
      )
      const field = mountField({ filter })
      await field.open()
      await field.type(' oslo ')
      expect(shown()).toEqual(['-europe', '-norway', 'oslo'])
      expect(filter.mock.calls[0]?.[1]).toBe('oslo')
      await field.type('nowhere')
      expect(document.querySelector('[role="tree"]')).toBeNull()
      expect(
        field.get('[data-part="search"]').hasAttribute('aria-controls'),
      ).toBe(false)
      expect(field.get('[data-part="empty"]').textContent).toBe('No matches')
    })
  })

  describe('data', () => {
    it('keeps a choice whose item goes away, and its last label', async () => {
      const field = mountField({ defaultValue: 'lyon', name: 'place' })
      const value = field.get('[data-part="value"]')
      const mirror = field.get('input[name="place"]') as HTMLInputElement
      const items = places()
      field.state['items'] = [items[2]]
      await nextTick()
      expect(value.textContent).toBe('Lyon')
      expect(mirror.value).toBe('lyon')
      // Renamed and moved.
      field.state['items'] = [{ value: 'lyon', label: 'Lyon (new)' }]
      await nextTick()
      expect(value.textContent).toBe('Lyon (new)')
      expect(field.events).toEqual([])
    })

    it('shows the label of a choice that leaves with the results it came from', async () => {
      const field = mountField({ modelValue: 'online' })
      field.state['modelValue'] = 'oslo'
      field.state['items'] = [{ value: 'online', label: 'Online' }]
      await nextTick()
      expect(field.get('[data-part="value"]').textContent).toBe('Oslo')
      field.state['modelValue'] = 'unknown'
      await nextTick()
      expect(field.get('[data-part="value"]').textContent).toBe('unknown')
    })

    it('keeps focus on its item after a reorder', async () => {
      const field = mountField({ searchable: false })
      await field.open()
      expect(focused()).toBe('europe')
      field.state['items'] = places().reverse()
      await settle()
      expect(shown()).toEqual(['online', '+africa', '+europe'])
      expect(focused()).toBe('europe')
    })

    it('finds a place for focus when items go away', async () => {
      const field = mountField({ defaultExpanded: ['africa'] })
      await field.open()
      field.get('[data-ghost-tree-value="nairobi"]').focus()
      field.state['items'] = places().slice(0, 1)
      await settle()
      expect(focused()).toBe('europe')
      field.state['items'] = []
      await settle()
      expect(focused()).toBe('search')
      expect(field.get('[data-part="empty"]').textContent).toBe('No options')
    })

    it('shows that a branch is loading and then its children', async () => {
      const items = reactive([
        { value: 'a', label: 'A', hasChildren: true, loading: false },
        { value: 'b', label: 'B', hasChildren: true, loading: true },
      ]) as { loading: boolean; children?: GhostTreeSelectItem[] }[]
      const field = mountField({ items })
      await field.open()
      expect(shown()).toEqual(['+a', '+b'])
      field.mark('b').click()
      await nextTick()
      const branch = field.get('[data-ghost-tree-value="b"]')
      expect(branch.getAttribute('aria-busy')).toBe('true')
      expect(branch.querySelector('[data-part="loading"]')?.textContent).toBe(
        'Loading',
      )
      expect(field.get('[role="status"]').textContent).toBe('Loading')
      Object.assign(items[1] ?? {}, {
        loading: false,
        children: [{ value: 'b/1', label: 'First' }],
      })
      await nextTick()
      expect(shown()).toEqual(['+a', '-b', 'b/1'])
      expect(branch.hasAttribute('aria-busy')).toBe(false)
    })

    it('shows the first item with a repeated value and warns', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const field = mountField({
        items: [
          {
            value: 'a',
            label: 'First',
            children: [{ value: 'b', label: 'B' }],
          },
          { value: 'b', label: 'Second' },
          { value: 'c', label: 'C' },
        ],
        defaultValue: 'b',
      })
      await field.open()
      expect(shown()).toEqual(['-a', 'b', 'c'])
      expect(field.get('[data-part="value"]').textContent).toBe('B')
      expect(String(warn.mock.calls[0]?.[0])).toContain('GHOST196')
    })
  })

  it('returns to the parent state that refuses a change', async () => {
    const field = mountField({
      modelValue: 'online',
      expanded: [],
      search: '',
      open: true,
    })
    await settle()
    field.mark('europe').click()
    await field.type('oslo')
    await settle()
    expect(shown()).toEqual(['+europe', '+africa', 'online'])
    expect((field.get('[data-part="search"]') as HTMLInputElement).value).toBe(
      '',
    )
    field.row('africa').click()
    await settle()
    expect(field.get('[data-part="value"]').textContent).toBe('Online')
    expect(document.querySelector('[role="dialog"]')).not.toBeNull()
    expect(field.events).toEqual([
      ['expanded', ['europe']],
      ['toggle', { value: 'europe', expanded: true }],
      ['search', 'oslo'],
      ['value', 'africa'],
      ['open', false],
    ])
  })

  it('passes items to the value and item slots', async () => {
    const field = mountField(
      { modelValue: 'lyon' },
      {
        slots: {
          value: ({ path, value, item }: GhostTreeSelectValueSlotProps) =>
            `${path.map((entry) => entry.label).join(' / ')} (${value}, ${String(item?.label)})`,
          item: (row: GhostTreeSelectItemSlotProps) =>
            `${row.item.label} ${String(row.level)} ${row.selected ? 'chosen' : ''}`,
        },
      },
    )
    const value = field.get('[data-part="value"]')
    expect(value.textContent).toBe('Europe / France / Lyon (lyon, Lyon)')
    await field.open()
    expect(field.row('lyon').textContent.trim()).toBe('Lyon 3 chosen')
    field.state['items'] = []
    await nextTick()
    expect(value.textContent).toBe(' (lyon, undefined)')
  })

  it('emits the default value, never undefined, on a reset in controlled mode', async () => {
    const team = ref<string | undefined>('lyon')
    const emitted: (string | undefined)[] = []
    const wrapper = mount(
      () =>
        h('form', [
          h(GhostTreeSelect, {
            items: places(),
            name: 'place',
            modelValue: team.value,
            defaultValue: 'nice',
            'onUpdate:modelValue': (next: string | undefined) => {
              emitted.push(next)
              team.value = next
            },
          }),
        ]),
      { attachTo: document.body },
    )
    const form = wrapper.element as HTMLFormElement
    form.reset()
    await waitForFormResetDeferral()
    await nextTick()
    expect(emitted).toEqual(['nice'])
    expect(new FormData(form).get('place')).toBe('nice')
    wrapper.unmount()
  })

  it('submits one value, resets it, and validates a required field', async () => {
    const wrapper = mount(
      () =>
        h('form', [
          h(
            GhostTreeSelect,
            { items: places(), name: 'place', required: true },
            () => [
              h(GhostTreeSelectTrigger, { 'aria-label': 'Place' }),
              h(GhostTreeSelectContent, { portal: false }),
            ],
          ),
        ]),
      { attachTo: document.body },
    )
    const form = wrapper.element as HTMLFormElement
    expect(form.checkValidity()).toBe(false)
    const trigger = wrapper.get('[role="combobox"]')
    expect(document.activeElement).toBe(trigger.element)
    await nextTick()
    expect(trigger.attributes('aria-invalid')).toBe('true')
    await trigger.trigger('click')
    await settle()
    // The inline search field belongs to no form.
    expect([...new FormData(form).keys()]).toEqual(['place'])
    await wrapper
      .get('[data-ghost-tree-value="online"] > [data-part="trigger"]')
      .trigger('click')
    expect(form.checkValidity()).toBe(true)
    expect(new FormData(form).getAll('place')).toEqual(['online'])
    form.reset()
    await waitForFormResetDeferral()
    await nextTick()
    expect(new FormData(form).getAll('place')).toEqual([''])
  })

  it('does nothing while it is disabled', async () => {
    const field = mountField({ disabled: true, name: 'place' })
    const trigger = field.trigger() as HTMLButtonElement
    expect(trigger.disabled).toBe(true)
    trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }))
    await nextTick()
    expect(field.events).toEqual([])
    expect(
      (field.get('input[name="place"]') as HTMLInputElement).disabled,
    ).toBe(true)
  })

  it.each(['Enter', ' ', 'ArrowDown', 'ArrowUp'])(
    'opens with %j',
    async (key) => {
      const field = mountField()
      field.root.value?.focus()
      expect(press(key).defaultPrevented).toBe(true)
      await settle()
      expect(focused()).toBe('search')
    },
  )

  it('makes another element a complete trigger', async () => {
    const field = mountField({}, { trigger: { as: 'div', id: 'mine' } })
    const trigger = field.trigger()
    expect(trigger.id).toBe('mine')
    expect(trigger.tabIndex).toBe(0)
    expect(trigger.hasAttribute('type')).toBe(false)
    trigger.focus()
    press('Enter')
    await settle()
    expect(focused()).toBe('search')
  })

  it('throws for a part outside the root', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    for (const [part, name] of [
      [GhostTreeSelectTrigger, 'GhostTreeSelectTrigger'],
      [GhostTreeSelectValue, 'GhostTreeSelectValue'],
      [GhostTreeSelectContent, 'GhostTreeSelectContent'],
    ] as const) {
      expect(() => mount(part)).toThrow(
        `${name} must be used inside GhostTreeSelect`,
      )
    }
  })

  it('renders the label on the server and hydrates', async () => {
    const app = () =>
      createSSRApp(() =>
        h(
          GhostTreeSelect,
          { items: places(), defaultValue: 'lyon', name: 'place' },
          () => [
            h(GhostTreeSelectTrigger, { 'aria-label': 'Place' }, () =>
              h(GhostTreeSelectValue),
            ),
            h(GhostTreeSelectContent),
          ],
        ),
      )
    const html = await renderToString(app())
    expect(html).toContain('Lyon')
    expect(html).not.toContain('role="dialog"')
    const container = document.createElement('div')
    container.innerHTML = html
    document.body.append(container)
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    app().mount(container)
    expect(error).not.toHaveBeenCalled()
    expect(warn).not.toHaveBeenCalled()
  })

  it('publishes the room for the content while open', async () => {
    const field = mountField()
    await field.open()
    const content = field.get('[role="dialog"]')
    const room = () =>
      content.style.getPropertyValue('--ghost-tree-select-available-height')
    await vi.waitFor(() => {
      expect(room()).toMatch(/px$/)
    })
    press('Escape')
    await settle()
    expect(document.querySelector('[role="dialog"]')).toBeNull()
    expect(room()).toBe('')
  })
})
