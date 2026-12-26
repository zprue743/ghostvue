import { describe, expect, it } from 'vitest'

import {
  readBlocks,
  readInline,
  withoutUndecidedLine,
  type Block,
} from '../../examples/chat-message/markdown.vue'

/*
 * The reader of examples/chat-message/markdown. The example reads all text so
 * far on each chunk, so checking every prefix covers every way to cut a reply.
 */

const HTML = '<p id="status"></p>\n<script>alert(1)</script>\n'
const NESTED = 'Write it like this:\n\n```js\nrun()\n```\n'
const REPLY = [
  'Start with `status.html`.\n\n',
  '```html\n',
  HTML,
  '```\n\n',
  '- One item\n- Another with `code`\n\n',
  '````md\n',
  NESTED,
  '````\n',
  'The end.',
].join('')

const codeOf = (blocks: Block[]) =>
  blocks.flatMap((block) => (block.type === 'code' ? [block] : []))

const textOf = (blocks: Block[]) =>
  blocks.flatMap((block) => {
    if (block.type === 'paragraph') return [block.text]
    return block.type === 'list' ? block.items : []
  })

describe('chat-message/markdown example', () => {
  it('keeps each fence exactly as it was written', () => {
    expect(readBlocks(REPLY)).toEqual([
      { type: 'paragraph', text: 'Start with `status.html`.' },
      { type: 'code', language: 'html', code: HTML, closed: true },
      { type: 'list', items: ['One item', 'Another with `code`'] },
      { type: 'code', language: 'md', code: NESTED, closed: true },
      { type: 'paragraph', text: 'The end.' },
    ])
  })

  it('shows only the start of the finished blocks at every point', () => {
    const finished = readBlocks(REPLY)
    let count = 0
    for (let end = 0; end <= REPLY.length; end++) {
      const received = REPLY.slice(0, end)
      const blocks = readBlocks(withoutUndecidedLine(received))
      expect(blocks.length, received).toBeGreaterThanOrEqual(count)
      count = blocks.length

      for (const [index, block] of blocks.entries()) {
        const whole = finished[index]
        expect(block.type, received).toBe(whole?.type)
        if (block.type !== 'code' || whole?.type !== 'code') continue
        expect(block.language, received).toBe(whole.language)
        expect(whole.code.startsWith(block.code), received).toBe(true)
        if (block.closed) expect(block.code, received).toBe(whole.code)
      }
      expect(textOf(blocks).join('\n'), received).not.toContain('```')
    }
    expect(count).toBe(finished.length)
  })

  it('takes the last line as it is once the reply has ended', () => {
    // Stopped inside the closing fence: the marks are part of the code.
    expect(readBlocks('```js\nrun()\n``')).toEqual([
      { type: 'code', language: 'js', code: 'run()\n``', closed: false },
    ])
    // No line break after the closing fence.
    expect(codeOf(readBlocks('```js\nrun()\n```'))).toEqual([
      { type: 'code', language: 'js', code: 'run()\n', closed: true },
    ])
    expect(readBlocks('``')).toEqual([{ type: 'paragraph', text: '``' }])
  })

  it('makes links of web addresses only and leaves markup as text', () => {
    expect(
      readInline('See [the docs](https://docs.example/a) or `run()`.'),
    ).toEqual([
      { type: 'text', text: 'See ' },
      { type: 'link', text: 'the docs', href: 'https://docs.example/a' },
      { type: 'text', text: ' or ' },
      { type: 'code', text: 'run()' },
      { type: 'text', text: '.' },
    ])
    for (const source of [
      '[Open](javascript:alert(1))',
      '[Open](data:text/html,<script>alert(1)</script>)',
      '<img src="x" onerror="alert(1)">',
      '[Open](https://docs.exam',
    ]) {
      expect(readInline(source)).toEqual([{ type: 'text', text: source }])
    }
  })
})
