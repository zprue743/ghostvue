import { mount, type VueWrapper } from '@vue/test-utils'
import {
  defineComponent,
  h,
  nextTick,
  reactive,
  ref,
  shallowReactive,
  type VNodeChild,
} from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type {
  GhostTreeSlotProps,
  GhostTreeVirtualItem,
  GhostTreeVirtualItemsExposed,
} from './ghost-tree'
import GhostTree from './GhostTree.vue'
import GhostTreeItem from './GhostTreeItem.vue'
import GhostTreeTrigger from './GhostTreeTrigger.vue'
import GhostTreeVirtualItems from './GhostTreeVirtualItems.vue'

/*
 * jsdom has no layout, so every row is mounted here. What is mounted, scroll
 * positions and sizes are tested in browsers (tests/e2e/tree-long-list.spec.ts).
 */

const FILES: readonly GhostTreeVirtualItem[] = [
  {
    value: 'docs',
    label: 'Docs',
    children: [
      { value: 'readme', label: 'Readme' },
      {
        value: 'guides',
        label: 'Guides',
        children: [
          { value: 'intro', label: 'Intro' },
          { value: 'advanced', label: 'Advanced' },
        ],
      },
    ],
  },
  { value: 'archive', label: 'Archive', hasChildren: true },
  {
    value: 'src',
    label: 'Src',
    children: [
      { value: 'main', label: 'Main' },
      { value: 'utils', label: 'Utils', disabled: true },
      { value: 'views', label: 'Views' },
    ],
  },
  { value: 'license', label: 'License' },
]
const ALL_OPEN = ['docs', 'guides', 'src']

const wrappers: VueWrapper[] = []

type Props = Record<string, unknown>

interface MountOptions {
  items?: readonly GhostTreeVirtualItem[]
  /** Props of the tree. The models are controlled by this fixture. */
  tree?: Props
  /** Props of the part. */
  part?: Props
  /** Slot of the part. */
  row?: (props: never) => VNodeChild
  /** Rendered beside the part. */
  beside?: () => VNodeChild
}

function mountTree(options: MountOptions = {}) {
  const tree: Props = shallowReactive<Props>({
    expanded: ALL_OPEN,
    ...options.tree,
  })
  const part: Props = shallowReactive<Props>({
    items: options.items ?? FILES,
    ...options.part,
  })
  const exposed = ref<GhostTreeVirtualItemsExposed>()
  let root: GhostTreeSlotProps | undefined
  const onUpdate = vi.fn()
  const wrapper = mount(
    defineComponent(
      () => () =>
        h(
          GhostTree as never,
          {
            'aria-label': 'Files',
            'onUpdate:modelValue': (value: unknown) => {
              onUpdate('modelValue', value)
              tree['modelValue'] = value
            },
            'onUpdate:expanded': (value: string[]) => {
              onUpdate('expanded', value)
              tree['expanded'] = value
            },
            ...tree,
          },
          {
            default: (props: GhostTreeSlotProps) => {
              root = props
              return [
                h(
                  GhostTreeVirtualItems as never,
                  { ref: exposed, ...part },
                  options.row ? { default: options.row } : undefined,
                ),
                options.beside?.(),
              ]
            },
          },
        ),
    ),
    { attachTo: document.body },
  )
  wrappers.push(wrapper)
  const row = (value: string) =>
    wrapper.get<HTMLElement>(`[data-ghost-tree-value="${value}"]`)
  return {
    wrapper,
    tree,
    part,
    row,
    onUpdate,
    root: (): GhostTreeSlotProps => {
      if (!root) throw new Error('The tree has not rendered')
      return root
    },
    scrollToItem: (value: string) => exposed.value?.scrollToItem(value),
    values: () =>
      wrapper
        .findAll('[role="treeitem"]')
        .map((item) => item.attributes('data-ghost-tree-value')),
    tabStops: () =>
      wrapper
        .findAll('[tabindex="0"]')
        .map((item) => item.attributes('data-ghost-tree-value') ?? 'tree'),
    /** The value of the focused row. */
    focused: () =>
      (document.activeElement as HTMLElement | null)?.dataset['ghostTreeValue'],
    press: async (key: string) => {
      document.activeElement?.dispatchEvent(
        new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
      )
      await nextTick()
      await nextTick()
    },
  }
}

const without = (
  items: readonly GhostTreeVirtualItem[],
  removed: string,
): GhostTreeVirtualItem[] =>
  items
    .filter(({ value }) => value !== removed)
    .map((item) =>
      item.children
        ? { ...item, children: without(item.children, removed) }
        : item,
    )

afterEach(() => {
  for (const wrapper of wrappers.splice(0)) wrapper.unmount()
  vi.restoreAllMocks()
})

describe('GhostTreeVirtualItems', () => {
  it('gives each row its level, position and count among its siblings', () => {
    const { wrapper } = mountTree()
    const rows = wrapper
      .findAll('[role="treeitem"]')
      .map((item) =>
        ['data-ghost-tree-value', 'aria-level', 'aria-posinset', 'aria-setsize']
          .map((name) => item.attributes(name))
          .join(' '),
      )
    expect(rows).toEqual([
      'docs 1 1 4',
      'readme 2 1 2',
      'guides 2 2 2',
      'intro 3 1 2',
      'advanced 3 2 2',
      'archive 1 2 4',
      'src 1 3 4',
      'main 2 1 3',
      'utils 2 2 3',
      'views 2 3 3',
      'license 1 4 4',
    ])
    // Rows are siblings of one another.
    expect(wrapper.findAll('[role="group"]')).toHaveLength(0)
    expect(wrapper.findAll('[role="tree"] > [role="treeitem"]')).toHaveLength(
      11,
    )
  })

  it('marks branches from the data, without aria-controls', () => {
    const { row, wrapper } = mountTree({ tree: { expanded: ['docs'] } })
    expect(row('docs').attributes('aria-expanded')).toBe('true')
    expect(row('src').attributes('aria-expanded')).toBe('false')
    // Its children are not loaded yet.
    expect(row('archive').attributes('aria-expanded')).toBe('false')
    expect(row('license').attributes('aria-expanded')).toBeUndefined()
    expect(wrapper.find('[aria-controls]').exists()).toBe(false)
  })

  it('shows the label, or the slot with the item and the state of its row', async () => {
    const plain = mountTree({ tree: { expanded: [] } })
    expect(plain.row('docs').text()).toBe('Docs')
    expect(plain.row('docs').find('.ghost-tree-trigger').exists()).toBe(true)

    const files: (GhostTreeVirtualItem & { size: number })[] = [
      { value: 'docs', label: 'Docs', hasChildren: true, size: 12 },
      { value: 'license', label: 'License', size: 3 },
    ]
    const { row, tree } = mountTree({
      tree: { expanded: [], modelValue: 'license' },
      items: files,
      row: ({
        item,
        expanded,
        selected,
      }: {
        item: (typeof files)[number]
        expanded: boolean
        selected: boolean
      }) =>
        h(
          GhostTreeTrigger,
          () =>
            `${item.label} ${String(item.size)} ${String(expanded)} ${String(selected)}`,
        ),
    })
    expect(row('docs').text()).toBe('Docs 12 false false')
    expect(row('license').text()).toBe('License 3 false true')
    tree['expanded'] = ['docs']
    await nextTick()
    expect(row('docs').text()).toBe('Docs 12 true false')
  })

  it('opens and closes branches through the expanded model', async () => {
    const { row, values, press, onUpdate, focused } = mountTree({
      tree: { expanded: [] },
    })
    expect(values()).toEqual(['docs', 'archive', 'src', 'license'])
    row('docs').element.focus()
    await press('ArrowRight')
    expect(onUpdate).toHaveBeenLastCalledWith('expanded', ['docs'])
    expect(values()).toEqual([
      'docs',
      'readme',
      'guides',
      'archive',
      'src',
      'license',
    ])
    await press('ArrowRight')
    expect(focused()).toBe('readme')
    await press('ArrowLeft')
    expect(focused()).toBe('docs')
  })

  it('moves over every open row, skips disabled items and finds typed labels', async () => {
    const { row, press, focused } = mountTree()
    row('docs').element.focus()
    await press('End')
    expect(focused()).toBe('license')
    await press('ArrowUp')
    expect(focused()).toBe('views')
    await press('ArrowUp')
    expect(focused()).toBe('main')
    await press('Home')
    expect(focused()).toBe('docs')
    await press('a')
    expect(focused()).toBe('advanced')
  })

  it('opens the siblings of a row with *', async () => {
    const { row, press, onUpdate } = mountTree({ tree: { expanded: [] } })
    row('license').element.focus()
    await press('*')
    expect(onUpdate).toHaveBeenCalledTimes(1)
    expect(onUpdate).toHaveBeenCalledWith('expanded', [
      'docs',
      'archive',
      'src',
    ])
  })

  it('has one Tab stop: the selected item in an open branch, else the first enabled one', async () => {
    const { tree, tabStops } = mountTree({ tree: { modelValue: 'views' } })
    await nextTick()
    expect(tabStops()).toEqual(['views'])

    tree['expanded'] = []
    await nextTick()
    expect(tabStops()).toHaveLength(1)
    expect(tabStops()).not.toContain('views')

    const disabledFirst = mountTree({
      items: [{ value: 'a', label: 'A', disabled: true }, ...FILES],
    })
    expect(disabledFirst.tabStops()).toEqual(['docs'])
  })

  it('accepts any item in the slot functions of the tree', () => {
    const { root, onUpdate } = mountTree({ tree: { expanded: [] } })
    // None of these rows is mounted.
    root().select('advanced')
    expect(onUpdate).toHaveBeenLastCalledWith('modelValue', 'advanced')
    root().toggleExpanded('guides')
    expect(onUpdate).toHaveBeenLastCalledWith('expanded', ['guides'])
    root().expandAllSiblings('src')
    expect(onUpdate).toHaveBeenLastCalledWith(
      'expanded',
      expect.arrayContaining(['docs', 'archive', 'src']),
    )
  })

  it('shows checked, partly checked and unchecked rows, also after they mount again', async () => {
    const { row, tree, part, wrapper } = mountTree({
      tree: {
        selectionMode: 'multiple',
        checkable: true,
        modelValue: ['main'],
      },
      part: { indeterminate: ['src'] },
    })
    const read = () =>
      ['src', 'main', 'views'].map((value) =>
        row(value).attributes('aria-checked'),
      )
    expect(read()).toEqual(['mixed', 'true', 'false'])
    expect(wrapper.find('[aria-selected]').exists()).toBe(false)

    tree['expanded'] = []
    await nextTick()
    expect(wrapper.find('[data-ghost-tree-value="main"]').exists()).toBe(false)
    tree['modelValue'] = ['main', 'views', 'src']
    part['indeterminate'] = []
    tree['expanded'] = ['src']
    await nextTick()
    expect(read()).toEqual(['true', 'true', 'true'])
  })

  it('marks an item whose children load, and shows them in the open branch', async () => {
    const { row, tree, part, values } = mountTree({ tree: { expanded: [] } })
    expect(row('archive').attributes('aria-busy')).toBeUndefined()
    const change = (next: Partial<GhostTreeVirtualItem>) =>
      FILES.map((item) =>
        item.value === 'archive' ? { ...item, ...next } : item,
      )

    tree['expanded'] = ['archive']
    part['items'] = change({ loading: true })
    await nextTick()
    expect(row('archive').attributes('aria-busy')).toBe('true')
    expect(row('archive').attributes('aria-expanded')).toBe('true')

    part['items'] = change({ children: [{ value: 'old', label: 'Old' }] })
    await nextTick()
    expect(row('archive').attributes('aria-busy')).toBeUndefined()
    expect(values()).toEqual(['docs', 'archive', 'old', 'src', 'license'])
  })

  it('follows items that the app changes in place', async () => {
    const items = reactive<
      { value: string; label: string; disabled?: boolean }[]
    >([
      { value: 'a', label: 'A' },
      { value: 'b', label: 'B' },
      { value: 'c', label: 'C' },
    ])
    const { row, press, focused, values } = mountTree({ items })
    row('a').element.focus()
    items[1] = { value: 'b', label: 'Renamed', disabled: true }
    await nextTick()
    expect(row('b').text()).toBe('Renamed')
    expect(row('b').attributes('aria-disabled')).toBe('true')
    await press('ArrowDown')
    expect(focused()).toBe('c')

    const [first] = items
    if (first) first.disabled = true
    items.push({ value: 'd', label: 'D' })
    await nextTick()
    expect(row('a').attributes('aria-disabled')).toBe('true')
    expect(values()).toEqual(['a', 'b', 'c', 'd'])
    expect(row('d').attributes('aria-setsize')).toBe('4')
  })

  it('does not change the items', () => {
    const before = JSON.stringify(FILES)
    mountTree({ items: Object.freeze([...FILES]) })
    expect(JSON.stringify(FILES)).toBe(before)
  })

  it('passes focus on when the focused item is removed, and emits nothing', async () => {
    const { row, part, focused, onUpdate, tabStops } = mountTree()
    row('main').element.focus()
    // The next enabled one, then the one before, then what is above.
    part['items'] = without(FILES, 'main')
    await nextTick()
    await nextTick()
    expect(focused()).toBe('views')
    expect(tabStops()).toEqual(['views'])

    part['items'] = without(without(FILES, 'main'), 'license')
    await nextTick()
    part['items'] = without(without(without(FILES, 'main'), 'license'), 'views')
    await nextTick()
    await nextTick()
    expect(focused()).toBe('src')
    expect(onUpdate).not.toHaveBeenCalled()
  })

  it('focuses the branch when it closes around the focused row', async () => {
    const { row, tree, focused } = mountTree()
    row('intro').element.focus()
    tree['expanded'] = ['src']
    await nextTick()
    await nextTick()
    expect(focused()).toBe('docs')
  })

  it('keeps focus on an item that moves to another branch', async () => {
    const { row, part, focused } = mountTree()
    // The tree watches for moved rows once it is mounted.
    await nextTick()
    row('intro').element.focus()
    const [docs, archive, src, license] = without(FILES, 'intro')
    part['items'] = [
      docs,
      archive,
      {
        ...src,
        children: [
          ...(src?.children ?? []),
          { value: 'intro', label: 'Intro' },
        ],
      },
      license,
    ]
    await nextTick()
    await nextTick()
    expect(focused()).toBe('intro')
    expect(row('intro').attributes('aria-level')).toBe('2')
  })

  it('never takes focus from elsewhere when items change', async () => {
    const { part, tree } = mountTree()
    const field = document.createElement('input')
    document.body.append(field)
    field.focus()
    part['items'] = without(FILES, 'docs')
    await nextTick()
    tree['expanded'] = []
    await nextTick()
    await nextTick()
    expect(document.activeElement).toBe(field)
    field.remove()
  })

  it('makes the empty tree the Tab stop, which holds focus until items come', async () => {
    const { wrapper, part, tabStops, focused, row } = mountTree({
      items: [{ value: 'a', label: 'A' }],
    })
    row('a').element.focus()
    part['items'] = []
    await nextTick()
    await nextTick()
    expect(tabStops()).toEqual(['tree'])
    expect(document.activeElement).toBe(wrapper.get('[role="tree"]').element)

    part['items'] = FILES
    await nextTick()
    await nextTick()
    expect(focused()).toBe('docs')
    expect(tabStops()).toEqual(['docs'])
    expect(wrapper.get('[role="tree"]').attributes('tabindex')).toBe('-1')
  })

  it('says from scrollToItem whether the row can be shown', async () => {
    const { scrollToItem, tree } = mountTree({ tree: { expanded: [] } })
    expect(scrollToItem('license')).toBe(true)
    expect(scrollToItem('intro')).toBe(false)
    expect(scrollToItem('unknown')).toBe(false)
    tree['expanded'] = ['docs', 'guides']
    await nextTick()
    expect(scrollToItem('intro')).toBe(true)
    expect(document.activeElement).toBe(document.body)
  })

  it('passes the look of a themed tree on to its rows', () => {
    const themed = mountTree({ tree: { 'data-themed': '' } })
    expect(themed.row('docs').attributes('data-themed')).toBe('')
    expect(
      themed.row('docs').get('.ghost-tree-trigger').attributes('data-themed'),
    ).toBe('')
    const plain = mountTree()
    expect(plain.wrapper.find('[data-themed]').exists()).toBe(false)
  })

  it('leaves a tree that no longer has the part as it was before', async () => {
    const shows = ref(true)
    const wrapper = mount(
      defineComponent(
        () => () =>
          h(GhostTree, { 'aria-label': 'Files' }, () =>
            shows.value
              ? h(GhostTreeVirtualItems, { items: FILES })
              : h(GhostTreeItem, { value: 'only' }, () =>
                  h(GhostTreeTrigger, () => 'Only'),
                ),
          ),
      ),
      { attachTo: document.body },
    )
    wrappers.push(wrapper)
    shows.value = false
    await nextTick()
    await nextTick()
    expect(wrapper.get('[role="tree"]').attributes('tabindex')).toBeUndefined()
    const only = wrapper.get('[role="treeitem"]')
    expect(only.attributes('tabindex')).toBe('0')
    expect(only.attributes('aria-level')).toBeUndefined()
  })

  it('must be inside a GhostTree', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    expect(() =>
      mount(GhostTreeVirtualItems, { props: { items: [] } }),
    ).toThrow('GhostTreeVirtualItems must be used inside GhostTree')
  })
})

describe('GhostTreeVirtualItems warnings', () => {
  const warnings = () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    return () => warn.mock.calls.map(([message]) => String(message))
  }

  it('has none for a plain tree without a layout', async () => {
    const read = warnings()
    mountTree()
    await nextTick()
    expect(read()).toEqual([])
  })

  it('names the first repeated value and shows its first item', async () => {
    const read = warnings()
    const { values } = mountTree({
      items: [
        {
          value: 'a',
          label: 'A',
          children: [
            { value: 'b', label: 'B' },
            { value: 'a', label: 'Again' },
          ],
        },
        { value: 'b', label: 'B again' },
      ],
      tree: { expanded: ['a'] },
    })
    await nextTick()
    expect(values()).toEqual(['a', 'b'])
    expect(read()).toHaveLength(1)
    expect(read()[0]).toContain('GHOST281')
    expect(read()[0]).toContain('"a"')
  })

  it.each([
    [
      'an ordinary item',
      () =>
        h(GhostTreeItem, { value: 'x' }, () => h(GhostTreeTrigger, () => 'X')),
    ],
    [
      'a second part',
      () => h(GhostTreeVirtualItems, { items: [{ value: 'x', label: 'X' }] }),
    ],
  ])('names %s beside it once', async (_name, beside) => {
    const read = warnings()
    const { part } = mountTree({ beside })
    await nextTick()
    part['items'] = without(FILES, 'docs')
    await nextTick()
    expect(
      read().filter((message) => message.includes('GHOST282')),
    ).toHaveLength(1)
  })

  describe('when nothing around the tree scrolls', () => {
    // A layout, as far as the part asks for one.
    beforeEach(() => {
      vi.useFakeTimers()
      vi.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(
        768,
      )
    })
    afterEach(() => {
      vi.useRealTimers()
      vi.unstubAllGlobals()
    })

    it('says so once a stylesheet had time to apply', () => {
      const read = warnings()
      mountTree({ tree: { expanded: [] } })
      vi.advanceTimersByTime(500)
      expect(read()).toEqual([])
      vi.advanceTimersByTime(1000)
      expect(read()).toHaveLength(1)
      expect(read()[0]).toContain('GHOST280')
      expect(read()[0]).toContain('all 4 rows')
    })

    it('stays silent when the tree scrolls a moment later', () => {
      let resize: () => void = () => undefined
      vi.stubGlobal(
        'ResizeObserver',
        class {
          constructor(callback: () => void) {
            resize = callback
          }
          observe = vi.fn()
          unobserve = vi.fn()
          disconnect = vi.fn()
        },
      )
      const read = warnings()
      const { wrapper } = mountTree()
      wrapper.get<HTMLElement>('[role="tree"]').element.style.overflowY = 'auto'
      resize()
      vi.advanceTimersByTime(5000)
      expect(read()).toEqual([])
    })

    it('stays silent when the tree is gone by then', () => {
      const read = warnings()
      mountTree().wrapper.unmount()
      vi.advanceTimersByTime(5000)
      expect(read()).toEqual([])
    })
  })
})
