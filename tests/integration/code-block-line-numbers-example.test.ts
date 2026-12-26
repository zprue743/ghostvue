import { mount, type DOMWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'

import LineNumbers from '../../examples/code-block/line-numbers.vue'

/*
 * GhostCodeLines renders numbers and a screen reader "Highlighted" next to the
 * source. Copy must still write only the source text, so
 * a quoted file pastes back exactly as it is on disk.
 */

afterEach(() => {
  Reflect.deleteProperty(navigator, 'clipboard')
})

const numberOf = (line: DOMWrapper<Element>) =>
  line.get('[data-part="line-number"]').text()

/** The source text of one rendered line: its tokens, without number or marker. */
function sourceOf(line: Element): string {
  return [...line.querySelectorAll('[class^="line-quote__token--"]')]
    .map((token) => token.textContent)
    .join('')
}

describe('code-block/line-numbers example', () => {
  it('renders one element per line, numbered from 40, with lines 47 to 49 highlighted', () => {
    const wrapper = mount(LineNumbers)
    const lines = wrapper.findAll('[data-part="code"] [data-part="line"]')

    expect(lines).toHaveLength(14)
    expect(lines.map(numberOf)).toEqual(
      Array.from({ length: 14 }, (_, index) => String(40 + index)),
    )

    const highlighted = lines.filter(
      (line) => line.attributes('data-highlighted') !== undefined,
    )
    expect(highlighted.map(numberOf)).toEqual(['47', '48', '49'])
    // Each highlighted line, and only those, carries the text equivalent.
    for (const line of lines) {
      expect(line.text().startsWith('Highlighted ')).toBe(
        highlighted.includes(line),
      )
    }

    expect(wrapper.get('figcaption').text()).toBe(
      'Highlighted: lines 47 to 49, where the retry waits for a delay capped at maxDelayMs.',
    )
    expect(wrapper.get('[data-part="title"]').text()).toBe(
      'retry.ts, lines 40 to 53',
    )
    wrapper.unmount()
  })

  it('folds after eleven lines, so the highlighted lines show while collapsed', () => {
    const wrapper = mount(LineNumbers)
    expect(wrapper.get('[data-part="root"]').attributes('data-fold')).toBe(
      'collapsed',
    )
    expect(wrapper.get('[data-part="fold-toggle"]').text()).toBe(
      'Show all 14 lines',
    )
    wrapper.unmount()
  })

  it('copies only the source text, without line numbers or the highlight marker', async () => {
    const writeText = vi.fn<(text: string) => Promise<void>>(() =>
      Promise.resolve(),
    )
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    })
    const wrapper = mount(LineNumbers)
    const lines = wrapper.findAll('[data-part="code"] [data-part="line"]')

    await wrapper.get('[data-part="copy"]').trigger('click')
    await nextTick()

    expect(writeText).toHaveBeenCalledTimes(1)
    const written = writeText.mock.calls[0]?.[0] ?? ''
    expect(written).toBe(
      `${lines.map((line) => sourceOf(line.element)).join('\n')}\n`,
    )
    expect(written.split('\n')[0]).toBe('export async function fetchWithRetry(')
    expect(written.split('\n')[5]).toBe('    const response = await fetch(url)')
    expect(written).not.toContain('Highlighted')
    expect(written).not.toMatch(/^\s*4\d/m)
    wrapper.unmount()
  })
})
