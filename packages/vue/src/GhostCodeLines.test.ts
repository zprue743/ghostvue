import { mount, type VueWrapper } from '@vue/test-utils'
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
  type MockInstance,
} from 'vitest'
import { h, type VNode } from 'vue'

import type { GhostCodeLine } from './ghost-code-block'
import GhostCodeBlock from './GhostCodeBlock.vue'
import GhostCodeLines from './GhostCodeLines.vue'
import { countCodeLines } from './use-ghost-code-block'

const mounted: VueWrapper[] = []
let warn: MockInstance<typeof console.warn>

beforeEach(() => {
  warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
})

afterEach(() => {
  while (mounted.length > 0) mounted.pop()?.unmount()
  vi.restoreAllMocks()
})

function mountLines(
  code: string,
  lines: Record<string, unknown> = {},
  block: Record<string, unknown> = {},
  line?: (props: { line: GhostCodeLine }) => VNode | VNode[],
): VueWrapper {
  const wrapper = mount(GhostCodeBlock, {
    props: { code, ...block },
    slots: { default: () => h(GhostCodeLines, lines, line ? { line } : {}) },
  }) as VueWrapper
  mounted.push(wrapper)
  return wrapper
}

const lineParts = (wrapper: VueWrapper) =>
  wrapper.findAll('[data-part="lines"] > [data-part="line"]')

const numbers = (wrapper: VueWrapper) =>
  wrapper.findAll('[data-part="line-number"]').map((part) => part.text())

const highlighted = (wrapper: VueWrapper) =>
  wrapper
    .findAll('[data-highlighted] > [data-part="line-number"]')
    .map((part) => part.text())

/** The code without the parts that cannot be selected. */
function selectableText(wrapper: VueWrapper): string {
  const code = wrapper
    .get('[data-part="code"]')
    .element.cloneNode(true) as Element
  for (const part of code.querySelectorAll('[style*="user-select: none"]')) {
    part.remove()
  }
  return code.textContent
}

describe('GhostCodeLines', () => {
  it.each([
    ['', 0],
    ['\n', 0],
    ['one', 1],
    ['one\n', 1],
    ['one\r\n', 1],
    ['\none\n\ntwo\n\n', 5],
    ['\r\none\r\n\r\ntwo\r\n\r\n', 5],
    ['same\nsame\n\tdéjà 👩‍👩‍👧 <b>\n', 3],
  ])('renders one line for each line of %j', (code, count) => {
    const wrapper = mountLines(code)
    expect(lineParts(wrapper)).toHaveLength(count)
    expect(count).toBe(countCodeLines(code))
    expect(selectableText(wrapper)).toBe(
      code.replace(/\r?\n$/, '').replaceAll('\r\n', '\n'),
    )
  })

  it('numbers the lines from startLine and highlights by the shown number', () => {
    const lines = { startLine: 40, highlightedLines: [41, 42, 41, 2, 99] }
    const wrapper = mountLines('a\nb\nc\n', lines)
    expect(numbers(wrapper)).toEqual(['40', '41', '42'])
    expect(highlighted(wrapper)).toEqual(['41', '42'])
    expect(warn).not.toHaveBeenCalled()
  })

  it.each([
    [0, ['0', '1'], ['1']],
    [1, ['1', '2'], ['1']],
  ])('accepts startLine %i', (startLine, shown, marked) => {
    const wrapper = mountLines('a\nb', { startLine, highlightedLines: [1] })
    expect(numbers(wrapper)).toEqual(shown)
    expect(highlighted(wrapper)).toEqual(marked)
    expect(warn).not.toHaveBeenCalled()
  })

  it.each([-1, 1.5, Number.NaN])(
    'warns about startLine %d and counts from 1',
    (startLine) => {
      const wrapper = mountLines('a\nb', { startLine })
      expect(numbers(wrapper)).toEqual(['1', '2'])
      expect(warn).toHaveBeenCalledTimes(1)
      expect(warn.mock.calls[0]?.[0]).toContain('GHOST266')
    },
  )

  it('makes every number as wide as the largest one', () => {
    const wrapper = mountLines('a\nb\nc', { startLine: 98 })
    expect(wrapper.get('[data-part="lines"]').attributes('style')).toContain(
      '--ghost-code-block-number-size: 4ch',
    )
  })

  it('says "Highlighted" first on a highlighted line, from the block messages', async () => {
    const wrapper = mountLines(
      'a\nb',
      { highlightedLines: [2] },
      { messages: { highlighted: 'Changed today' } },
    )
    const [first, second] = lineParts(wrapper)
    expect(first?.text()).toBe('1 a')
    expect(second?.text()).toBe('Changed today 2 b')

    await wrapper.setProps({ messages: {} })
    expect(lineParts(wrapper)[1]?.text()).toBe('Highlighted 2 b')
  })

  it('keeps the highlight when numbers are off', () => {
    const wrapper = mountLines('a\nb', {
      numbers: false,
      highlightedLines: [2],
    })
    expect(numbers(wrapper)).toEqual([])
    expect(lineParts(wrapper).map((line) => line.text())).toEqual([
      'a',
      'Highlighted b',
    ])
  })

  it('gives the line slot the number, index and text', () => {
    const received: GhostCodeLine[] = []
    const wrapper = mountLines('a\n\nb\n', { startLine: 7 }, {}, ({ line }) => {
      received.push(line)
      return h('i', line.text)
    })
    expect(received).toEqual([
      { number: 7, index: 0, text: 'a' },
      { number: 8, index: 1, text: '' },
      { number: 9, index: 2, text: 'b' },
    ])
    expect(wrapper.findAll('i')).toHaveLength(3)
    expect(selectableText(wrapper)).toBe('a\n\nb')
  })

  it('follows the code of its block', async () => {
    const wrapper = mountLines('a\nb')
    await wrapper.setProps({ code: 'c' })
    expect(lineParts(wrapper).map((line) => line.text())).toEqual(['1 c'])
  })

  it('puts each line break inside the line it ends', () => {
    // Between two lines that a theme turns into boxes, browsers drop it.
    const wrapper = mountLines('a\n\nb\n')
    expect(lineParts(wrapper).map((line) => line.element.textContent)).toEqual([
      '1 a\n',
      '2 \n',
      '3 b',
    ])
  })

  it('renders nothing and warns outside a code block', () => {
    const wrapper = mount(GhostCodeLines) as VueWrapper
    mounted.push(wrapper)
    expect(wrapper.find('[data-part]').exists()).toBe(false)
    expect(warn).toHaveBeenCalledTimes(1)
    expect(warn.mock.calls[0]?.[0]).toContain('GHOST265')
  })
})
