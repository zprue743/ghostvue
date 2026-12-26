import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp, h, nextTick, type Component } from 'vue'
import { renderToString } from 'vue/server-renderer'

import type {
  GhostAvatarGroupExposed,
  GhostAvatarGroupItem,
  GhostAvatarGroupProps,
} from './ghost-avatar-group'
import GhostAvatarGroup from './GhostAvatarGroup.vue'

const names = ['Ada Lovelace', 'Grace Hopper', 'Alan Turing', 'Mary Jackson']

function people(count: number): GhostAvatarGroupItem[] {
  return Array.from({ length: count }, (_, index) => ({
    id: String(index),
    name: names[index] ?? `Person ${String(index)}`,
  }))
}

let warnings: string[] = []

beforeEach(() => {
  warnings = []
  vi.spyOn(console, 'warn').mockImplementation((message: string) => {
    warnings.push(message)
  })
})

afterEach(() => {
  vi.restoreAllMocks()
})

function mountGroup(
  props: GhostAvatarGroupProps,
  options: { slots?: Record<string, unknown>; name?: string } = {},
) {
  // A generic SFC is typed as a function, which `mount` cannot infer from.
  return mount(GhostAvatarGroup as Component, {
    props: { ...props },
    attrs: options.name === '' ? {} : { 'aria-label': 'Members' },
    ...(options.slots ? { slots: options.slots } : {}),
  })
}

type Group = ReturnType<typeof mountGroup>

const items = (wrapper: Group) => wrapper.findAll('[data-part="item"]')
const overflow = (wrapper: Group) => wrapper.find('[data-part="overflow"]')

/** Text that assistive technology reads: everything outside `aria-hidden`. */
function readText(element: Element): string {
  const clone = element.cloneNode(true) as Element
  for (const node of clone.querySelectorAll('[aria-hidden="true"]')) {
    node.remove()
  }
  return clone.textContent.trim()
}

describe('GhostAvatarGroup', () => {
  it('is a named list with a full name for each person and for the count', () => {
    const wrapper = mountGroup({ items: people(4), max: 3 })
    expect(wrapper.find('ul').exists()).toBe(true)
    expect(wrapper.attributes()).toMatchObject({
      role: 'list',
      'aria-label': 'Members',
      'data-part': 'root',
      class: 'ghost-avatar-group',
    })
    expect(items(wrapper).map(({ element }) => readText(element))).toEqual(
      names.slice(0, 3),
    )
    const count = overflow(wrapper)
    expect(readText(count.element)).toBe('1 more')
    expect(count.get('[aria-hidden="true"]').text()).toBe('+1')
    expect(wrapper.findAll('.ghost-avatar[aria-hidden="true"]')).toHaveLength(3)
    expect(warnings).toEqual([])
  })

  it.each<
    [
      length: number,
      max: number | undefined,
      total: number | undefined,
      shown: number,
      hidden: number,
    ]
  >([
    [5, 4, undefined, 4, 1],
    [5, 5, undefined, 5, 0],
    [5, 6, undefined, 5, 0],
    [5, undefined, undefined, 5, 0],
    [5, 0, undefined, 0, 5],
    [5, 2.9, undefined, 2, 3],
    [5, 3, 128, 3, 125],
    [5, undefined, 128, 5, 123],
    [0, 4, 12, 0, 12],
    // A total below the loaded people, or no number, is ignored.
    [5, 3, 2, 3, 2],
    [5, 3, Number.NaN, 3, 2],
    [5, 3, Number.POSITIVE_INFINITY, 3, 2],
  ])(
    'with %s items, max %s and total %s shows %s and counts %s',
    (length, max, total, shown, hidden) => {
      const wrapper = mountGroup({ items: people(length), max, total })
      expect(items(wrapper)).toHaveLength(shown)
      const count = overflow(wrapper)
      expect(count.exists()).toBe(hidden > 0)
      if (hidden > 0) {
        expect(count.text()).toContain(`+${String(hidden)}`)
        expect(readText(count.element)).toBe(`${String(hidden)} more`)
      }
      expect(warnings).toEqual([])
    },
  )

  it.each([-1, Number.NaN, Number.POSITIVE_INFINITY])(
    'shows everyone and warns for max %s',
    (max) => {
      const wrapper = mountGroup({ items: people(3), max })
      expect(items(wrapper)).toHaveLength(3)
      expect(warnings).toHaveLength(1)
      expect(warnings[0]).toContain('GHOST213')
    },
  )

  it('keeps everyone who stays mounted and in order after an insertion', async () => {
    const before = people(4)
    const wrapper = mountGroup({ items: before, max: 3 })
    const elements = items(wrapper).map(({ element }) => element)
    await wrapper.setProps({
      items: [{ id: 'new', name: 'Lin Clark' }, ...before],
    })
    const after = items(wrapper)
    expect(after.map(({ element }) => readText(element))).toEqual([
      'Lin Clark',
      names[0],
      names[1],
    ])
    expect(after[1]?.element).toBe(elements[0])
    expect(after[2]?.element).toBe(elements[1])
    expect(readText(overflow(wrapper).element)).toBe('2 more')
  })

  it('leaves no stale name, count or label when the people change', async () => {
    const wrapper = mountGroup({ items: people(4), max: 2 })
    await wrapper.setProps({ items: [{ id: '0', name: 'Renamed Person' }] })
    expect(items(wrapper).map(({ element }) => readText(element))).toEqual([
      'Renamed Person',
    ])
    expect(overflow(wrapper).exists()).toBe(false)
    expect(wrapper.text()).not.toContain('Ada')
  })

  it('renders nothing without people, and comes back', async () => {
    const wrapper = mountGroup({ items: [] })
    const exposed = wrapper.vm as unknown as GhostAvatarGroupExposed
    expect(wrapper.find('ul').exists()).toBe(false)
    expect(exposed.element).toBeNull()
    await wrapper.setProps({ items: people(1) })
    expect(exposed.element).toBe(wrapper.get('ul').element)
    expect(exposed.element?.getAttribute('aria-label')).toBe('Members')
  })

  it('takes the count label from messages', () => {
    const wrapper = mountGroup({
      items: people(4),
      max: 1,
      messages: { overflow: (count) => `and ${String(count)} other guests` },
    })
    expect(readText(overflow(wrapper).element)).toBe('and 3 other guests')
  })

  it('gives slots the items, and hides none of their content', () => {
    const seen: unknown[] = []
    const all = people(4).map((person) => ({ ...person, url: `#${person.id}` }))
    const wrapper = mountGroup(
      { items: all, max: 2, total: 9 },
      {
        slots: {
          item: ({ item, index }: { item: (typeof all)[0]; index: number }) =>
            h('a', { href: item.url }, `${String(index)} ${item.name}`),
          overflow: (slotProps: unknown) => {
            seen.push(slotProps)
            return h('button', 'Show all')
          },
        },
      },
    )
    expect(items(wrapper).map((item) => item.html())).toEqual([
      '<li data-part="item"><a href="#0">0 Ada Lovelace</a></li>',
      '<li data-part="item"><a href="#1">1 Grace Hopper</a></li>',
    ])
    expect(seen).toEqual([
      { hiddenItems: all.slice(2), hiddenCount: 7, label: '7 more' },
    ])
    expect(wrapper.find('[aria-hidden]').exists()).toBe(false)
  })

  it('warns about duplicate ids and a missing name', async () => {
    mountGroup({
      items: [
        { id: 'a', name: 'Ada' },
        { id: 'a', name: 'Grace' },
      ],
    })
    expect(warnings.join()).toContain('GHOST214')
    expect(warnings.join()).not.toContain('GHOST212')

    warnings = []
    const unnamed = mountGroup({ items: [] }, { name: '' })
    await nextTick()
    expect(warnings).toEqual([])
    await unnamed.setProps({ items: people(1) })
    await nextTick()
    expect(warnings).toHaveLength(1)
    expect(warnings[0]).toContain('GHOST212')
  })

  it('renders the same markup on the server and hydrates it', async () => {
    const app = {
      render: () =>
        h('div', [
          h(GhostAvatarGroup, {
            items: people(4),
            max: 2,
            'aria-label': 'Members',
          } as never),
        ]),
    }
    const html = await renderToString(createSSRApp(app))
    expect(html).toContain('Ada Lovelace')
    expect(html).toContain('2 more')
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const container = document.createElement('div')
    container.innerHTML = html
    const client = createSSRApp(app)
    client.mount(container)
    await nextTick()
    expect(warnings).toEqual([])
    expect(error).not.toHaveBeenCalled()
    client.unmount()
  })
})
