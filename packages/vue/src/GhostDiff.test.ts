import { computeLineDiff, toLineDiffRows } from '@ghostvue/core/diff'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  createCommentVNode,
  defineComponent,
  h,
  nextTick,
  reactive,
  ref,
  shallowRef,
} from 'vue'

import type {
  GhostDiffExposed,
  GhostDiffHunk,
  GhostDiffHunksProps,
  GhostDiffLine,
  GhostDiffProps,
  GhostDiffSourceHunk,
} from './ghost-diff'
import GhostDiff from './GhostDiff.vue'

const before = '1\n2\n3\n4\n5\n6\n7\n8\n9\n'
const after = before.replace('5\n', 'five\n')

interface BelowLineProps {
  line: GhostDiffLine
  hunk: GhostDiffHunk | undefined
}

type Wrapper = ReturnType<typeof mountDiff>

function mountDiff(
  props: Partial<GhostDiffProps> = {},
  options: Record<string, unknown> = {},
) {
  return mount(GhostDiff, { props: { before, after, ...props }, ...options })
}

/** Rows as `old|new|sign|hidden text|text`, or the text of a gap. */
function rows(wrapper: Wrapper): string[] {
  return wrapper.findAll('tbody > tr').map((row) => {
    if (row.attributes('data-part') === 'gap') return row.text()
    const cell = (part: string) => row.get(`[data-part="${part}"]`)
    const [sign, hidden] = cell('change').findAll('span')
    return [
      cell('before-line').text(),
      cell('after-line').text(),
      sign?.text() ?? '',
      hidden?.text() ?? '',
      cell('text').element.textContent,
    ].join('|')
  })
}

const part = (wrapper: Wrapper, name: string) =>
  wrapper.find(`[data-part="${name}"]`)

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('GhostDiff', () => {
  it('renders changed lines with numbers, signs and text equivalents, context and gaps', () => {
    const wrapper = mountDiff({ contextLines: 1 })
    expect(rows(wrapper)).toEqual([
      '3 unchanged lines',
      '4|4|||4',
      '5||-|Removed|5',
      '|5|+|Added|five',
      '6|6|||6',
      '3 unchanged lines',
    ])
    expect(
      wrapper
        .findAll('[data-part="line"]')
        .map((row) => row.attributes('data-change')),
    ).toEqual(['unchanged', 'removed', 'added', 'unchanged'])
    expect(part(wrapper, 'summary').text()).toBe('1 added, 1 removed')
    // The sign is decoration; the hidden text carries the meaning.
    for (const cell of wrapper.findAll('[data-part="change"] > :first-child')) {
      expect(cell.attributes('aria-hidden')).toBe('true')
    }
  })

  it('keeps three context lines by default, marks a gap of one line, and shows all lines with Infinity', async () => {
    const wrapper = mountDiff()
    expect(rows(wrapper).at(0)).toBe('1 unchanged line')
    expect(rows(wrapper).at(-1)).toBe('1 unchanged line')
    await wrapper.setProps({ contextLines: Infinity })
    expect(rows(wrapper)).toHaveLength(10)
    expect(part(wrapper, 'gap').exists()).toBe(false)
    await wrapper.setProps({ contextLines: 0 })
    expect(rows(wrapper)).toHaveLength(4)
  })

  it.each([-1, 1.5, Number.NaN])(
    'warns and keeps three context lines for contextLines %s',
    (contextLines) => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const wrapper = mountDiff({ contextLines })
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('GHOST136'))
      expect(rows(wrapper)).toHaveLength(10)
    },
  )

  it('shows a new file as added and a deleted file as removed, without gaps', async () => {
    const wrapper = mountDiff({ before: '', after: 'a\nb\n' })
    expect(rows(wrapper)).toEqual(['|1|+|Added|a', '|2|+|Added|b'])
    await wrapper.setProps({ before: 'a\nb\n', after: '' })
    expect(rows(wrapper)).toEqual(['1||-|Removed|a', '2||-|Removed|b'])
  })

  it('says that nothing changed and renders no table for equal texts', () => {
    const wrapper = mountDiff({ after: before, title: 'a.ts' })
    expect(part(wrapper, 'summary').text()).toBe('No changed lines')
    expect(wrapper.find('table').exists()).toBe(false)
    expect(part(wrapper, 'note').exists()).toBe(false)
  })

  it('shows every line of equal texts, unmarked, only with Infinity', async () => {
    const wrapper = mountDiff({
      before: 'a\r\n\nb',
      after: 'a\n\nb',
      contextLines: Infinity,
    })
    const unmarked = ['1|1|||a', '2|2|||', '3|3|||b']
    expect(rows(wrapper)).toEqual(unmarked)
    expect(
      wrapper
        .findAll('[data-part="line"]')
        .map((line) => line.attributes('data-change')),
    ).toEqual(['unchanged', 'unchanged', 'unchanged'])
    expect(part(wrapper, 'summary').text()).toBe('No changed lines')
    expect(part(wrapper, 'note').text()).toBe(
      '1 line differs only in its line ending.',
    )
    const exposed = wrapper.vm as unknown as GhostDiffExposed
    expect([exposed.added, exposed.removed]).toEqual([0, 0])

    await wrapper.setProps({ wrap: true })
    expect(rows(wrapper)).toEqual(unmarked)
    for (const contextLines of [0, 3, 1e9]) {
      await wrapper.setProps({ contextLines })
      expect(wrapper.find('table').exists(), String(contextLines)).toBe(false)
    }
    await wrapper.setProps({ before: '', after: '', contextLines: Infinity })
    expect(wrapper.find('table').exists()).toBe(false)
  })

  it('keeps the table and the content below a line when the last change goes away', async () => {
    const wrapper = mountDiff(
      { contextLines: Infinity },
      {
        slots: {
          belowLine: ({ line, hunk }: BelowLineProps) =>
            line.afterLine === 2 ? h('p', hunk ? 'changed' : 'note') : [],
        },
      },
    )
    const table = wrapper.get('table').element
    const note = wrapper.get('p').element
    await wrapper.setProps({ after: before })
    expect(wrapper.get('table').element).toBe(table)
    expect(wrapper.get('p').element).toBe(note)
    expect(wrapper.findAll('[data-part="line"]')).toHaveLength(9)
    await wrapper.setProps({ after })
    expect(wrapper.get('table').element).toBe(table)
    expect(wrapper.findAll('[data-part="line"]')).toHaveLength(10)
  })

  it('reports line ending changes with and without other changes', async () => {
    const wrapper = mountDiff({ before: 'a\r\nb\r\n', after: 'a\nb\n' })
    expect(part(wrapper, 'note').text()).toBe(
      '2 lines differ only in their line ending.',
    )
    expect(part(wrapper, 'summary').text()).toBe('No changed lines')
    await wrapper.setProps({ after: 'a\nc\n' })
    expect(part(wrapper, 'note').text()).toBe(
      '1 line differs only in its line ending.',
    )
    expect(part(wrapper, 'summary').text()).toBe('1 added, 1 removed')
  })

  it('names the table from the title and heads its four columns', async () => {
    const wrapper = mountDiff()
    expect(wrapper.get('table').attributes('aria-label')).toBe('Changes')
    expect(part(wrapper, 'title').exists()).toBe(false)
    await wrapper.setProps({ title: 'auth.ts' })
    expect(wrapper.get('table').attributes('aria-label')).toBe(
      'Changes in auth.ts',
    )
    expect(part(wrapper, 'title').text()).toBe('auth.ts')
    expect(
      wrapper.findAll('th[scope="col"]').map((header) => header.text()),
    ).toEqual(['Old line', 'New line', 'Change', 'Text'])
  })

  it('renders markup in a text as text and keeps leading spaces', () => {
    const wrapper = mountDiff({ before: '', after: '    <b>x</b>' })
    const line = part(wrapper, 'text').element as HTMLElement
    expect(line.textContent).toBe('    <b>x</b>')
    expect(line.querySelector('b')).toBeNull()
    expect(line.style.whiteSpace).toBe('pre')
    expect(line.getAttribute('translate')).toBe('no')
  })

  it('ends every line with a break, so that copying keeps lines apart and blank ones', () => {
    const wrapper = mountDiff(
      { before: '', after: 'a\n\n  \n' },
      { slots: { line: ({ line }: { line: GhostDiffLine }) => line.text } },
    )
    const texts = wrapper.findAll('[data-part="text"]')
    expect(texts.map((text) => text.element.textContent)).toEqual([
      'a',
      '',
      '  ',
    ])
    expect(texts.map((text) => text.element.lastElementChild?.tagName)).toEqual(
      ['BR', 'BR', 'BR'],
    )
  })

  it('wraps long lines and says so on the root with wrap', async () => {
    const wrapper = mountDiff()
    expect(wrapper.attributes('data-wrap')).toBeUndefined()
    await wrapper.setProps({ wrap: true })
    expect(wrapper.attributes('data-wrap')).toBe('')
    const line = part(wrapper, 'text').element as HTMLElement
    expect(line.style.whiteSpace).toBe('pre-wrap')
  })

  it('renders the title, actions and line slots, once per shown line', () => {
    const seen: GhostDiffLine[] = []
    const wrapper = mountDiff(
      { contextLines: 0 },
      {
        slots: {
          title: () => h('h2', 'auth.ts'),
          actions: () => h('button', 'Accept'),
          line: ({ line }: { line: GhostDiffLine }) => {
            seen.push(line)
            return h('mark', line.text)
          },
        },
      },
    )
    expect(wrapper.get('[data-part="title"] > h2').text()).toBe('auth.ts')
    expect(wrapper.get('[data-part="header"] > button').text()).toBe('Accept')
    expect(seen).toEqual([
      {
        change: 'removed',
        text: '5',
        beforeLine: 5,
        afterLine: null,
        counterpart: 'five',
      },
      {
        change: 'added',
        text: 'five',
        beforeLine: null,
        afterLine: 5,
        counterpart: '5',
      },
    ])
    expect(wrapper.findAll('code > mark')).toHaveLength(2)
  })

  it('keeps each text in its own direction, whatever surrounds it', () => {
    const isolated = (wrapper: Wrapper) =>
      wrapper.findAll('bdi').map((text) => text.text())
    expect(isolated(mountDiff({ title: '.gitignore' }))).toEqual([
      '.gitignore',
      '1 added, 1 removed',
      '1 unchanged line',
      '1 unchanged line',
    ])
    expect(isolated(mountDiff({ before: 'a\r\n', after: 'a\n' }))).toEqual([
      'No changed lines',
      '1 line differs only in its line ending.',
    ])
  })

  it('merges messages over the defaults and follows a reactive object', async () => {
    const messages = reactive({
      added: 'Neu',
      skipped: (count: number) => `… ${String(count)}`,
      label: (title: string | undefined) => `Diff: ${title ?? ''}`,
    })
    const wrapper = mountDiff({ messages, title: 'a', contextLines: 0 })
    expect(rows(wrapper)).toEqual([
      '… 4',
      '5||-|Removed|5',
      '|5|+|Neu|five',
      '… 4',
    ])
    expect(wrapper.get('table').attributes('aria-label')).toBe('Diff: a')
    messages.added = 'New'
    await nextTick()
    expect(rows(wrapper)[2]).toBe('|5|+|New|five')
  })

  it('merges class and style, passes other attributes to the root and owns its hooks', () => {
    const wrapper = mountDiff(
      {},
      {
        attrs: {
          class: 'mine',
          style: 'color: red',
          id: 'd',
          'data-part': 'x',
        },
      },
    )
    expect(wrapper.classes()).toEqual(['ghost-diff', 'mine'])
    expect(wrapper.attributes()).toMatchObject({ id: 'd', 'data-part': 'root' })
    expect((wrapper.element as HTMLElement).style.color).toBe('red')
  })

  it('exposes the root and counts that follow the texts', async () => {
    const wrapper = mountDiff()
    const exposed = wrapper.vm as unknown as GhostDiffExposed
    expect(exposed.element).toBe(wrapper.element)
    expect([exposed.added, exposed.removed]).toEqual([1, 1])
    await wrapper.setProps({ after: `${before}10\n11\n` })
    expect([exposed.added, exposed.removed]).toEqual([2, 0])
    wrapper.unmount()
    expect(exposed.element).toBeNull()
  })

  it.each([
    ['repeated lines', 'a\nb\na\nb\n', 'a\na\nb\nb\n'],
    ['an insertion', 'a\nb\n', 'a\nx\nb\n'],
    ['a deletion', 'a\nx\nb\n', 'a\nb\n'],
    ['a new file', '', 'a\nb\n'],
    ['a deleted file', 'a\nb\n', ''],
    ['a missing final line break', 'a\nb\n', 'a\nb'],
    ['two distant changes', before, `x\n${before}y\n`],
  ])(
    'shows what @ghostvue/core/diff computes for %s',
    (_name, oldText, newText) => {
      const wrapper = mountDiff({ before: oldText, after: newText })
      const diff = computeLineDiff(oldText, newText)
      const exposed = wrapper.vm as unknown as GhostDiffExposed
      expect([exposed.added, exposed.removed]).toEqual([
        diff.added,
        diff.removed,
      ])
      const changes = {
        added: ['+', 'Added'],
        removed: ['-', 'Removed'],
        unchanged: ['', ''],
      }
      const expected = toLineDiffRows(diff.lines).map((row) =>
        row.kind === 'gap'
          ? `${String(row.count)} unchanged lines`
          : [
              row.line.beforeLine ?? '',
              row.line.afterLine ?? '',
              ...changes[row.line.change],
              row.line.text,
            ].join('|'),
      )
      // Without changes the component shows a note instead of the table.
      expect(rows(wrapper)).toEqual(
        diff.added + diff.removed > 0 ? expected : [],
      )
    },
  )

  describe('hunks', () => {
    // The change of `before` and `after`, with one line around it.
    const hunks: GhostDiffSourceHunk[] = [
      {
        beforeStart: 4,
        afterStart: 4,
        lines: [
          { change: 'unchanged', text: '4' },
          { change: 'removed', text: '5' },
          { change: 'added', text: 'five' },
          { change: 'unchanged', text: '6' },
        ],
      },
    ]
    const mountHunks = (
      props: Partial<GhostDiffHunksProps> = {},
      options: Record<string, unknown> = {},
    ) => mount(GhostDiff, { props: { hunks, ...props }, ...options })

    it('shows what the two texts show', () => {
      const slots = {
        line: ({ line }: { line: GhostDiffLine }) =>
          `${line.text} ${line.counterpart ?? ''}`,
        belowLine: ({ hunk }: { hunk: GhostDiffHunk | undefined }) =>
          hunk ? JSON.stringify(hunk) : [],
      }
      const fromTexts = mountDiff({ contextLines: 1 }, { slots })
      const fromHunks = mountHunks({ afterLineCount: 9 }, { slots })
      expect(fromHunks.html()).toBe(fromTexts.html())
      expect(fromHunks.find('[data-part="below"]').text()).toContain(
        '"beforeStart":5',
      )
      const exposed = fromHunks.vm as unknown as GhostDiffExposed
      expect([exposed.added, exposed.removed]).toEqual([1, 1])
    })

    it('shows every given line whatever contextLines says, and no marker for an unknown end', async () => {
      const wrapper = mountHunks({ contextLines: 0 })
      expect(rows(wrapper)).toEqual([
        '3 unchanged lines',
        '4|4|||4',
        '5||-|Removed|5',
        '|5|+|Added|five',
        '6|6|||6',
      ])
      await wrapper.setProps({ afterLineCount: 7 })
      expect(rows(wrapper).at(-1)).toBe('1 unchanged line')
    })

    it('says that nothing changed for no hunks', () => {
      const wrapper = mountHunks({ hunks: [], afterLineCount: 9 })
      expect(part(wrapper, 'summary').text()).toBe('No changed lines')
      expect(wrapper.find('table').exists()).toBe(false)
    })

    it('shows given lines that did not change, with their markers', async () => {
      const unchanged = (start: number, texts: string[]) => [
        {
          beforeStart: start,
          afterStart: start,
          lines: texts.map((text) => ({ change: 'unchanged' as const, text })),
        },
      ]
      const wrapper = mountHunks({ hunks: unchanged(1, ['a', '', 'b']) })
      expect(rows(wrapper)).toEqual(['1|1|||a', '2|2|||', '3|3|||b'])
      expect(part(wrapper, 'summary').text()).toBe('No changed lines')

      await wrapper.setProps({
        hunks: unchanged(40, ['a', 'b', 'c']),
        afterLineCount: 100,
        contextLines: 0,
      })
      expect(rows(wrapper)).toEqual([
        '39 unchanged lines',
        '40|40|||a',
        '41|41|||b',
        '42|42|||c',
        '58 unchanged lines',
      ])

      await wrapper.setProps({ hunks: unchanged(40, []) })
      expect(wrapper.find('table').exists()).toBe(false)
    })

    it('changes from hunks to texts and back', async () => {
      const wrapper = mountHunks()
      const first = rows(wrapper)
      await wrapper.setProps({ hunks: undefined, before: 'a\n', after: 'b\n' })
      expect(rows(wrapper)).toEqual(['1||-|Removed|a', '|1|+|Added|b'])
      await wrapper.setProps({ hunks, before: undefined, after: undefined })
      expect(rows(wrapper)).toEqual(first)
    })

    it('warns about both inputs and shows the hunks', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const props = { hunks, before: 'a\n', after: 'b\n' }
      const wrapper = mount(GhostDiff, {
        props: props as unknown as GhostDiffHunksProps,
      })
      expect(rows(wrapper)[1]).toBe('4|4|||4')
      expect(warn).toHaveBeenCalledOnce()
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('GHOST267'))
    })

    it.each([
      ['nothing', {}],
      ['one text', { after: 'b\n' }],
    ])('warns about %s and does not throw', (_name, props) => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      mount(GhostDiff, { props: props as unknown as GhostDiffHunksProps })
      expect(warn).toHaveBeenCalledOnce()
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('GHOST269'))
    })

    const line = { change: 'removed', text: 'x' } as const
    const pair = [line, { change: 'added', text: 'y' }] as const
    it.each<[string, GhostDiffSourceHunk[], number]>([
      [
        'hunks out of order',
        [
          { beforeStart: 9, afterStart: 9, lines: pair },
          { beforeStart: 2, afterStart: 2, lines: pair },
        ],
        1,
      ],
      [
        'overlapping hunks',
        [
          { beforeStart: 2, afterStart: 2, lines: [...pair, ...pair] },
          { beforeStart: 3, afterStart: 3, lines: pair },
        ],
        1,
      ],
      [
        'a start below 1',
        [{ beforeStart: -4, afterStart: -4, lines: pair }],
        0,
      ],
      [
        'different numbers of skipped lines',
        [{ beforeStart: 5, afterStart: 2, lines: pair }],
        0,
      ],
    ])(
      'shows the lines of %s, names the hunk and never a negative number',
      (_name, bad, index) => {
        const warn = vi
          .spyOn(console, 'warn')
          .mockImplementation(() => undefined)
        const wrapper = mountHunks({ hunks: bad })
        expect(wrapper.findAll('[data-part="line"]')).toHaveLength(
          bad.flatMap((hunk) => hunk.lines).length,
        )
        expect(rows(wrapper).join('\n')).not.toMatch(/-\d/)
        expect(warn).toHaveBeenCalledOnce()
        expect(warn).toHaveBeenCalledWith(
          expect.stringMatching(
            new RegExp(`GHOST268.*hunks\\[${String(index)}\\]`, 's'),
          ),
        )
      },
    )
  })

  describe('rows below a line', () => {
    interface BelowProps {
      line: GhostDiffLine
      hunk: GhostDiffHunk | undefined
    }

    it('calls the slot once per shown line, with the hunk on the last line of a change', () => {
      const seen: BelowProps[] = []
      const wrapper = mountDiff(
        { contextLines: 1 },
        {
          slots: {
            belowLine: (props: BelowProps) => {
              seen.push(props)
              return props.hunk ? h('button', 'Accept') : []
            },
          },
        },
      )
      expect(seen.map(({ line, hunk }) => [line.text, hunk])).toEqual([
        ['4', undefined],
        ['5', undefined],
        [
          'five',
          {
            index: 0,
            beforeStart: 5,
            beforeCount: 1,
            afterStart: 5,
            afterCount: 1,
          },
        ],
        ['6', undefined],
      ])
      expect(
        wrapper.findAll('tbody > tr').map((row) => row.attributes('data-part')),
      ).toEqual(['gap', 'line', 'line', 'line', 'below-row', 'line', 'gap'])
      const cell = wrapper.get('[data-part="below-row"] > td')
      expect(cell.attributes()).toMatchObject({
        'data-part': 'below',
        colspan: '4',
      })
      expect((cell.element as HTMLElement).style.userSelect).toBe('text')
      expect(cell.get('button').text()).toBe('Accept')
    })

    const Empty = defineComponent({ render: () => null })

    it.each([
      ['nothing', () => [], 0],
      ['a comment', () => [createCommentVNode('v-if')], 0],
      ['white space', () => [' \n'], 0],
      ['text', () => ['Looks good'], 4],
      ['an empty component', () => [h(Empty)], 4],
    ])('adds a row for %s only when it is content', (_name, slot, count) => {
      const wrapper = mountDiff(
        { contextLines: 1 },
        { slots: { belowLine: slot } },
      )
      expect(wrapper.findAll('[data-part="below-row"]')).toHaveLength(count)
    })

    it('adds and drops a row with the state its slot reads, and keeps the others', async () => {
      const open = ref(new Set([5]))
      const wrapper = mountDiff(
        {},
        {
          slots: {
            belowLine: ({ line }: BelowProps) =>
              line.afterLine !== null && open.value.has(line.afterLine)
                ? h('p', `Thread ${String(line.afterLine)}`)
                : [],
          },
        },
      )
      const threads = () => wrapper.findAll('[data-part="below"] p')
      const [first] = threads()
      expect(threads().map((thread) => thread.text())).toEqual(['Thread 5'])
      open.value = new Set([5, 6])
      await nextTick()
      expect(threads().map((thread) => thread.text())).toEqual([
        'Thread 5',
        'Thread 6',
      ])
      // More context puts lines before it; the thread stays the same element.
      await wrapper.setProps({ contextLines: Infinity })
      expect(threads()[0]?.element).toBe(first?.element)
      open.value = new Set()
      await nextTick()
      expect(threads()).toEqual([])
    })

    it('follows a slot that comes and goes', async () => {
      const review = shallowRef(false)
      const Host = defineComponent({
        setup: () => () =>
          h(
            GhostDiff,
            { before, after },
            {
              ...(review.value ? { belowLine: () => 'Comment' } : {}),
            },
          ),
      })
      const wrapper = mount(Host)
      const table = () => wrapper.get('table').element as HTMLElement
      expect(table().style.minWidth).toBe('')
      review.value = true
      await nextTick()
      expect(wrapper.findAll('[data-part="below-row"]')).toHaveLength(8)
      expect(table().style.minWidth).toBe('100%')
      review.value = false
      await nextTick()
      expect(wrapper.findAll('[data-part="below-row"]')).toHaveLength(0)
      expect(table().style.minWidth).toBe('')
    })
  })

  describe('viewport tab stop', () => {
    // jsdom has no layout, so the scroll metrics are the fixture.
    function stubLayout(scrollWidth: number) {
      vi.stubGlobal('requestAnimationFrame', (run: () => void) => {
        run()
        return 0
      })
      vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(100)
      vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockReturnValue(
        scrollWidth,
      )
    }

    it('is a named region and tab stop only while lines overflow', async () => {
      stubLayout(300)
      const wrapper = mountDiff({ title: 'a.ts' }, { attachTo: document.body })
      await nextTick()
      expect(part(wrapper, 'viewport').attributes()).toMatchObject({
        tabindex: '0',
        role: 'region',
        'aria-label': 'Changes in a.ts',
        'data-overflow': 'horizontal',
        dir: 'ltr',
      })
      stubLayout(100)
      await wrapper.setProps({ wrap: true })
      await nextTick()
      const viewport = part(wrapper, 'viewport')
      expect(viewport.attributes('data-overflow')).toBe('none')
      expect(viewport.attributes('tabindex')).toBeUndefined()
      expect(viewport.attributes('role')).toBeUndefined()
      expect(viewport.attributes('aria-label')).toBeUndefined()
      wrapper.unmount()
    })

    it('follows controls that a component in the line slot adds or drops', async () => {
      stubLayout(300)
      const linked = ref(true)
      // Reads its own state, so GhostDiff itself does not update.
      const LineLink = defineComponent({
        setup: () => () =>
          linked.value ? h('a', { href: '#line' }, 'line') : h('span', 'line'),
      })
      const wrapper = mountDiff(
        {},
        { attachTo: document.body, slots: { line: () => h(LineLink) } },
      )
      await nextTick()
      const tabindex = () => part(wrapper, 'viewport').attributes('tabindex')
      expect(tabindex()).toBeUndefined()
      linked.value = false
      await vi.waitFor(() => {
        expect(tabindex()).toBe('0')
      })
      linked.value = true
      await vi.waitFor(() => {
        expect(tabindex()).toBeUndefined()
      })
      wrapper.unmount()
    })
  })
})
