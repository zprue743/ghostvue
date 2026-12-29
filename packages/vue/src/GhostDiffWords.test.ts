import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h } from 'vue'

import type { GhostDiffLine } from './ghost-diff'
import GhostDiff from './GhostDiff.vue'
import GhostDiffWords from './GhostDiffWords.vue'

function mountWords(before: string, after: string) {
  return mount(GhostDiff, {
    props: { before, after },
    slots: {
      line: ({ line }: { line: GhostDiffLine }) => h(GhostDiffWords, { line }),
    },
  })
}

/** What each line holds: its text, and its elements as HTML. */
const texts = (wrapper: ReturnType<typeof mountWords>) =>
  wrapper.findAll('[data-part="text"]').map((line) =>
    [...line.element.childNodes]
      .filter((node) => node.nodeType !== Node.COMMENT_NODE)
      .map((node) =>
        node instanceof Element ? node.outerHTML : node.nodeValue,
      )
      .join('')
      // The break that ends every line belongs to GhostDiff.
      .replace(/<br>$/, ''),
  )

describe('GhostDiffWords', () => {
  it('marks the changed words of a changed line and nothing else', () => {
    const wrapper = mountWords(
      'Hello Ada,\nYour order ships today.\n',
      'Hello Ada,\nYour order <b>arrives</b> today.\n\n',
    )
    expect(texts(wrapper)).toEqual([
      'Hello Ada,',
      'Your order <mark data-part="word">ships</mark> today.',
      'Your order <mark data-part="word">&lt;b&gt;arrives&lt;/b&gt;</mark> today.',
      '',
    ])
  })

  it('follows the texts', async () => {
    const wrapper = mountWords('let a = 1\n', 'let a = 2\n')
    expect(wrapper.findAll('mark').map((mark) => mark.text())).toEqual([
      '1',
      '2',
    ])
    await wrapper.setProps({ after: 'let b = 1\n' })
    expect(wrapper.findAll('mark').map((mark) => mark.text())).toEqual([
      'a',
      'b',
    ])
    await wrapper.setProps({ after: 'nothing in common\n' })
    expect(texts(wrapper)).toEqual(['let a = 1', 'nothing in common'])
  })
})
