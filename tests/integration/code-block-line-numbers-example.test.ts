import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'

import LineNumbers from '../../examples/code-block/line-numbers.vue'

/*
 * The line-number recipe renders numbers and a screen reader "Highlighted:"
 * prefix next to the source. Copy must still write only the source text, so
 * a quoted file pastes back exactly as it is on disk.
 */

afterEach(() => {
  Reflect.deleteProperty(navigator, 'clipboard')
})

/** The source text of one rendered line: its tokens, without number or marker. */
function sourceOf(line: Element): string {
  return [...line.querySelectorAll('[class^="line-quote__token--"]')]
    .map((token) => token.textContent)
    .join('')
}

describe('code-block/line-numbers example', () => {
  it('renders one element per line, numbered from 40, with lines 47 to 49 highlighted', () => {
    const wrapper = mount(LineNumbers)
    const lines = wrapper.findAll('[data-part="code"] .line-quote__line')

    expect(lines).toHaveLength(14)
    expect(lines.map((line) => line.attributes('data-line'))).toEqual(
      Array.from({ length: 14 }, (_, index) => String(40 + index)),
    )

    const highlighted = lines.filter((line) =>
      line.classes('line-quote__line--highlighted'),
    )
    expect(highlighted.map((line) => line.attributes('data-line'))).toEqual([
      '47',
      '48',
      '49',
    ])
    // Each highlighted line, and only those, carries the text equivalent.
    for (const line of lines) {
      const marker = line.find('.line-quote__marker')
      expect(marker.exists()).toBe(
        line.classes('line-quote__line--highlighted'),
      )
      if (marker.exists()) expect(marker.text()).toBe('Highlighted:')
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
    const lines = wrapper.findAll('[data-part="code"] .line-quote__line')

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
