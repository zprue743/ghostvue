import { computeLineDiff } from '@ghostvue/core/diff'
import { mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { h, nextTick } from 'vue'

import type {
  GhostDiffExposed,
  GhostDiffHunk,
  GhostDiffLine,
} from './ghost-diff'
import GhostConfigProvider from './GhostConfigProvider.vue'
import GhostDiff from './GhostDiff.vue'
import GhostDiffSideBySide from './GhostDiffSideBySide.vue'

type BelowLine = (props: {
  line: GhostDiffLine
  hunk: GhostDiffHunk | undefined
}) => unknown

const before = 'import x\n\na = 1\nb = 2\nc = 3\nkeep\nlast'
const after = 'import x\n\na = 10\nkeep\nnew\nlast'

function mountSides(
  props: Record<string, unknown> = {},
  options: Record<string, unknown> = {},
) {
  return mount(GhostDiffSideBySide, {
    props: { before, after, ...props },
    ...options,
  } as never) as unknown as VueWrapper
}

/** Cells of a line's row as `number|text equivalent|text` or `empty`. */
function rows(wrapper: VueWrapper): string[] {
  return wrapper
    .findAll('tbody > tr')
    .filter((row) => row.attributes('data-part') !== 'below-row')
    .map((row) => {
      if (row.attributes('data-part') === 'gap') return row.text()
      return row
        .findAll(':scope > [data-part="content"], :scope > [data-part="empty"]')
        .map((cell) => {
          if (cell.attributes('data-part') === 'empty') return 'empty'
          const number = cell.element.previousElementSibling?.textContent
          const hidden = cell.find('[data-part="change"] + span')
          return [
            number,
            hidden.exists() ? hidden.text() : '',
            cell.get('[data-part="text"]').element.textContent,
          ].join('|')
        })
        .join(' ~ ')
    })
}

/** Gives every element this width and collects what observes its size. */
function stubLayout(initial: number) {
  let width = initial
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(
    () => width,
  )
  const frames = new Map<number, () => void>()
  let frame = 0
  vi.stubGlobal('requestAnimationFrame', (callback: () => void) => {
    frames.set((frame += 1), callback)
    return frame
  })
  vi.stubGlobal('cancelAnimationFrame', (id: number) => frames.delete(id))
  async function paint() {
    for (const [id, callback] of frames) {
      frames.delete(id)
      callback()
    }
    await nextTick()
  }
  const callbacks = new Set<() => void>()
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(private callback: () => void) {}
      observe() {
        callbacks.add(this.callback)
      }
      disconnect() {
        callbacks.delete(this.callback)
      }
    },
  )
  return {
    callbacks,
    paint,
    async resize(next: number) {
      width = next
      for (const callback of callbacks) callback()
      await paint()
    },
  }
}

const layoutOf = (wrapper: VueWrapper) =>
  wrapper.get('[data-part="root"]').attributes('data-layout')

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

describe('GhostDiffSideBySide', () => {
  it('puts old and new lines beside each other, with empty cells and markers', () => {
    const wrapper = mountSides({ contextLines: 1 })
    expect(rows(wrapper)).toEqual([
      '1 unchanged line',
      '2|| ~ 2||',
      '3|Removed|a = 1 ~ 3|Added|a = 10',
      '4|Removed|b = 2 ~ empty',
      '5|Removed|c = 3 ~ empty',
      '6||keep ~ 4||keep',
      'empty ~ 5|Added|new',
      '7||last ~ 6||last',
    ])
    expect(layoutOf(wrapper)).toBe('side-by-side')
    expect(wrapper.get('[data-part="summary"]').text()).toBe(
      '2 added, 3 removed',
    )
    expect(wrapper.get('[data-part="gap"] > td').attributes('colspan')).toBe(
      '4',
    )
    expect(wrapper.findAll('th').map((cell) => cell.text())).toEqual([
      'Old line',
      'Old text',
      'New line',
      'New text',
    ])
    expect(
      wrapper
        .findAll('[data-side]')
        .map(
          (cell) =>
            `${cell.attributes('data-side') ?? ''} ${cell.attributes('data-change') ?? ''}`,
        )
        .slice(2, 5),
    ).toEqual(['before removed', 'after added', 'before removed'])
    expect(wrapper.find('tr[data-change]').exists()).toBe(false)
  })

  it('shows each text in its column, whatever changed', () => {
    let seed = 7
    const random = (limit: number) =>
      (seed = (seed * 48271) % 2147483647) % limit
    const text = () =>
      Array.from({ length: random(9) }, () => 'abc'.charAt(random(4)))
    for (let round = 0; round < 150; round += 1) {
      const [old, next] = [text(), text()]
      const wrapper = mountSides({
        before: old.join('\n'),
        after: next.join('\n'),
        contextLines: Infinity,
      })
      const { lines } = computeLineDiff(old.join('\n'), next.join('\n'))
      if (lines.every((line) => line.change === 'unchanged')) continue
      for (const [side, own] of [
        ['before', 'removed'],
        ['after', 'added'],
      ] as const) {
        const cells = wrapper.findAll(`[data-side="${side}"]`)
        const shown = lines.filter(
          ({ change }) => change === own || change === 'unchanged',
        )
        expect(cells.map((cell) => cell.get('code').text())).toEqual(
          shown.map((line) => line.text),
        )
        expect(
          cells.map((cell) =>
            Number(cell.element.previousElementSibling?.textContent),
          ),
        ).toEqual(shown.map((_, index) => index + 1))
      }
      wrapper.unmount()
    }
  })

  it('pairs the lines that are compared for changed words', () => {
    const pairs: string[] = []
    mountSides(
      {},
      {
        slots: {
          line: ({ line }: { line: GhostDiffLine }) => {
            pairs.push(`${line.text}>${line.counterpart ?? ''}`)
            return h('b', line.text)
          },
        },
      },
    )
    expect(pairs).toContain('a = 1>a = 10')
    expect(pairs).toContain('a = 10>a = 1')
    expect(pairs).toContain('b = 2>')
    // An unchanged line is in both columns.
    expect(pairs.filter((pair) => pair === 'keep>')).toHaveLength(2)
  })

  it('calls belowLine once per shown line, with the values GhostDiff gives, in the last row of a change', () => {
    const calls = (render: (options: object) => unknown) => {
      const seen: { line: string; hunk: GhostDiffHunk | undefined }[] = []
      const belowLine: BelowLine = ({ line, hunk }) => {
        seen.push({
          line: `${String(line.beforeLine)}:${String(line.afterLine)}`,
          hunk,
        })
        return hunk ? h('button', String(hunk.index)) : []
      }
      const wrapper = render({
        props: { before, after },
        slots: { belowLine },
      }) as VueWrapper
      return { seen, wrapper }
    }
    const one = calls((options) => mount(GhostDiff, options as never))
    const two = calls((options) => mount(GhostDiffSideBySide, options as never))
    const lines = (all: typeof one.seen) => all.map(({ line }) => line).sort()
    const hunks = (all: typeof one.seen) =>
      all.flatMap(({ hunk }) => (hunk ? [hunk] : []))
    expect(lines(two.seen)).toEqual(lines(one.seen))
    expect(hunks(two.seen)).toEqual(hunks(one.seen))
    // The first change ends on an old line, the second one on a new line.
    expect(two.seen.filter(({ hunk }) => hunk).map(({ line }) => line)).toEqual(
      ['5:null', 'null:5'],
    )
    const [first, second] = two.wrapper.findAll('[data-part="below-row"]')
    expect(
      first?.findAll('td').map((cell) => cell.attributes('data-part')),
    ).toEqual(['below', 'empty'])
    expect(first?.element.previousElementSibling?.textContent).toContain(
      'c = 3',
    )
    expect(
      second?.findAll('td').map((cell) => cell.attributes('data-part')),
    ).toEqual(['empty', 'below'])
  })

  it('puts content for both lines of a row under their own sides', () => {
    const wrapper = mountSides(
      {},
      {
        slots: {
          belowLine: ({ line }: { line: GhostDiffLine }) =>
            ['a = 1', 'a = 10', 'last'].includes(line.text)
              ? h('p', `about ${line.text}`)
              : [],
        },
      },
    )
    expect(
      wrapper
        .findAll('[data-part="below-row"]')
        .map((row) => row.findAll('td').map((cell) => cell.text())),
    ).toEqual([
      ['about a = 1', 'about a = 10'],
      ['', 'about last'],
    ])
  })

  it('keeps runs apart that meet at a hunk that does not fit', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const wrapper = mountSides(
      {
        before: undefined,
        after: undefined,
        hunks: [
          {
            beforeStart: 5,
            afterStart: 5,
            lines: [{ change: 'removed', text: 'x' }],
          },
          {
            beforeStart: 1,
            afterStart: 1,
            lines: [{ change: 'added', text: 'y' }],
          },
        ],
      },
      {
        slots: {
          belowLine: ({ hunk }: { hunk: GhostDiffHunk | undefined }) =>
            hunk ? h('i', String(hunk.index)) : [],
        },
      },
    )
    expect(rows(wrapper)).toEqual([
      '4 unchanged lines',
      '5|Removed|x ~ empty',
      'empty ~ 1|Added|y',
    ])
    expect(wrapper.findAll('i').map((mark) => mark.text())).toEqual(['0', '1'])
  })

  it('takes hunks, the counts and the note of GhostDiff', async () => {
    const wrapper = mountSides({
      before: undefined,
      after: undefined,
      afterLineCount: 20,
      hunks: [
        {
          beforeStart: 8,
          afterStart: 8,
          lines: [
            { change: 'removed', text: 'x' },
            { change: 'added', text: 'y' },
          ],
        },
      ],
    })
    expect(rows(wrapper)).toEqual([
      '7 unchanged lines',
      '8|Removed|x ~ 8|Added|y',
      '12 unchanged lines',
    ])
    const exposed = wrapper.vm as unknown as GhostDiffExposed
    expect([exposed.added, exposed.removed]).toEqual([1, 1])
    expect(exposed.element).toBe(wrapper.element)

    await wrapper.setProps({
      hunks: undefined,
      before: 'a\r\n',
      after: 'a\n',
    })
    expect(wrapper.get('[data-part="note"]').text()).toBe(
      '1 line differs only in its line ending.',
    )
    expect(wrapper.find('table').exists()).toBe(false)
    expect(wrapper.get('[data-part="summary"]').text()).toBe('No changed lines')
  })

  it('shows unchanged text in both layouts, and keeps its table and content below a line', async () => {
    const layout = stubLayout(1200)
    const wrapper = mountSides(
      { before: 'a\n\nb', after: 'a\n\nc', contextLines: Infinity },
      {
        attachTo: document.body,
        slots: {
          belowLine: (({ line }) =>
            line.afterLine === 1 ? h('p', 'note') : []) satisfies BelowLine,
        },
      },
    )
    const table = wrapper.get('table').element
    const note = wrapper.get('p').element
    await wrapper.setProps({ after: 'a\n\nb' })
    expect(wrapper.get('table').element).toBe(table)
    expect(wrapper.get('p').element).toBe(note)
    expect(wrapper.get('[data-part="summary"]').text()).toBe('No changed lines')

    const numbers = (side: string) =>
      wrapper.findAll(`[data-part="${side}-line"]`).map((cell) => cell.text())
    const texts = () =>
      wrapper
        .findAll('[data-part="text"]')
        .map((text) => text.element.textContent)
    const expectUnmarked = () => {
      expect(numbers('before')).toEqual(['1', '2', '3'])
      expect(numbers('after')).toEqual(['1', '2', '3'])
      expect(wrapper.get('tbody').text()).not.toMatch(/[+-]|Added|Removed/)
      expect(
        wrapper.find('[data-part="line"] > [data-part="empty"]').exists(),
      ).toBe(false)
      expect(
        wrapper.find('[data-change="added"], [data-change="removed"]').exists(),
      ).toBe(false)
    }
    expect(texts()).toEqual(['a', 'a', '', '', 'b', 'b'])
    expectUnmarked()
    await layout.resize(400)
    expect(layoutOf(wrapper)).toBe('one-column')
    expect(texts()).toEqual(['a', '', 'b'])
    expectUnmarked()

    const oneColumn = wrapper.get('table').element
    await wrapper.setProps({ after: 'a\n\nc' })
    expect(wrapper.get('table').element).toBe(oneColumn)

    await wrapper.setProps({ after: 'a\n\nb', contextLines: 3 })
    expect(wrapper.find('table').exists()).toBe(false)
    await wrapper.setProps({ before: '', after: '', contextLines: Infinity })
    expect(wrapper.find('table').exists()).toBe(false)
    wrapper.unmount()
  })

  it.each([1200, 400])(
    'shows given hunks without a change at %i px',
    async (width) => {
      const { paint } = stubLayout(width)
      const hunk = (texts: string[]) => ({
        beforeStart: 40,
        afterStart: 40,
        lines: texts.map((text) => ({ change: 'unchanged', text })),
      })
      const wrapper = mountSides({
        before: undefined,
        after: undefined,
        hunks: [hunk(['a', 'b', 'c'])],
        afterLineCount: 100,
      })
      await paint()
      const parts = wrapper.findAll('tbody > tr')
      expect(parts.map((row) => row.attributes('data-part'))).toEqual([
        'gap',
        'line',
        'line',
        'line',
        'gap',
      ])
      expect(parts.at(0)?.text()).toBe('39 unchanged lines')
      expect(parts.at(-1)?.text()).toBe('58 unchanged lines')
      await wrapper.setProps({ hunks: [hunk([])] })
      expect(wrapper.find('table').exists()).toBe(false)
    },
  )

  it('takes messages, and ignores wrap', () => {
    const wrapper = mountSides(
      {
        title: 'a.ts',
        messages: {
          beforeContentHeader: 'Was',
          afterContentHeader: 'Is',
          added: 'Plus',
        },
      },
      {
        attrs: { wrap: false, class: 'mine', id: 'diff', style: 'color: red' },
      },
    )
    expect(wrapper.findAll('th').map((cell) => cell.text())).toEqual([
      'Old line',
      'Was',
      'New line',
      'Is',
    ])
    expect(rows(wrapper)[2]).toBe('3|Removed|a = 1 ~ 3|Plus|a = 10')
    expect(wrapper.get('table').attributes('aria-label')).toBe(
      'Changes in a.ts',
    )
    expect(wrapper.attributes('wrap')).toBeUndefined()
    expect(wrapper.attributes('id')).toBe('diff')
    expect(wrapper.classes()).toEqual(['ghost-diff', 'mine'])
    expect(wrapper.attributes('style')).toContain('color: red')
  })

  it('reads the diff messages of a config provider, below its own', () => {
    const wrapper = mount(GhostConfigProvider, {
      props: {
        messages: { diff: { afterContentHeader: 'Is', added: 'Plus' } },
      },
      slots: {
        default: () =>
          h(GhostDiffSideBySide, { before, after, messages: { added: 'New' } }),
      },
    }) as VueWrapper
    expect(wrapper.findAll('th').map((cell) => cell.text())).toEqual([
      'Old line',
      'Old text',
      'New line',
      'Is',
    ])
    expect(rows(wrapper)[2]).toBe('3|Removed|a = 1 ~ 3|New|a = 10')
  })

  describe('width', () => {
    const slots = {
      title: () => h('h2', 'a.ts'),
      actions: () => h('button', { id: 'action' }, 'Copy'),
      line: ({ line }: { line: GhostDiffLine }) => h('b', line.text),
      belowLine: (({ hunk }) =>
        hunk ? h('input', { class: 'field' }) : []) satisfies BelowLine,
    }

    it('shows the one column of a wrapped GhostDiff below 720 px, and two sides from there', async () => {
      const layout = stubLayout(719)
      const wrapper = mountSides({}, { slots })
      await nextTick()
      expect(layoutOf(wrapper)).toBe('one-column')
      const one = mount(GhostDiff, {
        props: { before, after, wrap: true },
        slots,
      })
      const table = (from: { get: VueWrapper['get'] }) =>
        // Without the comment that Vue leaves for the missing column widths.
        from
          .get('[data-part="table"]')
          .html()
          .replaceAll(/\s*<!--v-if-->/g, '')
          // Only here, long words below a line wrap.
          .replaceAll(
            /(<tr data-part="below-row") style="overflow-wrap: anywhere;"/g,
            '$1',
          )
      // The widths of a scrolling table are not needed: this one wraps.
      expect(table(wrapper)).toBe(table(one))

      await layout.resize(720)
      expect(layoutOf(wrapper)).toBe('side-by-side')
      await wrapper.setProps({ minWidth: 800 })
      await nextTick()
      expect(layoutOf(wrapper)).toBe('one-column')
      wrapper.unmount()
      one.unmount()
      expect(layout.callbacks.size).toBe(0)
    })

    it('keeps the header in place when the layout changes', async () => {
      const layout = stubLayout(1000)
      const wrapper = mountSides({}, { slots, attachTo: document.body })
      const action = wrapper.get<HTMLElement>('#action').element
      action.focus()
      await layout.resize(400)
      expect(layoutOf(wrapper)).toBe('one-column')
      expect(document.activeElement).toBe(action)
      wrapper.unmount()
    })

    it('waits with a change until the focus has left the table', async () => {
      const layout = stubLayout(1000)
      const wrapper = mountSides({}, { slots, attachTo: document.body })
      const [first, second] = wrapper
        .findAll<HTMLInputElement>('.field')
        .map((field) => field.element)
      first?.focus()
      await layout.resize(400)
      expect(document.activeElement).toBe(first)
      expect(layoutOf(wrapper)).toBe('side-by-side')
      second?.focus()
      await layout.paint()
      expect(document.activeElement).toBe(second)
      expect(layoutOf(wrapper)).toBe('side-by-side')
      second?.blur()
      await layout.paint()
      expect(layoutOf(wrapper)).toBe('one-column')
      wrapper.unmount()
    })

    it('keeps its layout while it is hidden', async () => {
      const layout = stubLayout(0)
      const wrapper = mountSides()
      await nextTick()
      expect(layoutOf(wrapper)).toBe('side-by-side')
      await layout.resize(300)
      await layout.resize(0)
      expect(layoutOf(wrapper)).toBe('one-column')
    })
  })

  it('selects only the side that was pressed, until the other one is', async () => {
    const wrapper = mountSides()
    const table = wrapper.get<HTMLElement>('table')
    vi.spyOn(table.element, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(100, 0, 800, 100),
    )
    const selectable = () =>
      ['before', 'after'].map((side) =>
        table.element.style.getPropertyValue(`--_ghost-diff-select-${side}`),
      )
    expect(selectable()).toEqual(['text', 'text'])
    await table.trigger('pointerdown', { clientX: 499 })
    expect(selectable()).toEqual(['text', 'none'])
    await table.trigger('pointerdown', { clientX: 501 })
    expect(selectable()).toEqual(['none', 'text'])
  })
})
