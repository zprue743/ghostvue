import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { mount } from '@vue/test-utils'
import type * as Shiki from 'shiki'
import { codeToTokens } from 'shiki'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'

import HighlightedCode from '../../apps/playground/src/shiki-lines/HighlightedCode.vue'
import HighlightedDiff from '../../apps/playground/src/shiki-lines/HighlightedDiff.vue'
import { expectSsrHydration } from '../support/ssr-hydration'

/*
 * The Shiki recipe of the code block and diff pages, with the installed Shiki
 * (docs/components/code-block-spec.md#code-highlighter).
 */
vi.mock('shiki', async (importOriginal) => {
  const shiki = await importOriginal<typeof Shiki>()
  return { ...shiki, codeToTokens: vi.fn(shiki.codeToTokens) }
})
const highlight = vi.mocked(codeToTokens)

const source = `const tag = '<script>alert("hé 👋🏽")</script>'

\treturn  tag // repeated
\treturn  tag // repeated
`
const edited = source.replace('const', 'let')

const lineTexts = (root: ParentNode, part: string) =>
  [...root.querySelectorAll(`[data-part="${part}"]`)].map(
    (line) => line.textContent,
  )
const tokenCount = (root: ParentNode) =>
  root.querySelectorAll('[style*="--shiki-light"]').length

/** Shown lines of the code block, without numbers and line breaks. */
function codeLines(root: Element): string[] {
  const code = root.cloneNode(true) as Element
  for (const number of code.querySelectorAll('[data-part="line-number"]')) {
    number.remove()
  }
  return lineTexts(code, 'line').map((text) => text.replace(/\n$/, ''))
}

beforeEach(() => {
  highlight.mockClear()
})

describe('useShikiLines', () => {
  it.each([
    ['code-block', 'use-shiki-lines.ts'],
    ['code-block', 'HighlightedCode.vue'],
    ['diff', 'HighlightedDiff.vue'],
  ])('tests the code that the %s page shows: %s', (page, file) => {
    const read = (path: string) =>
      readFileSync(join(process.cwd(), path), 'utf8')
    expect(read(`docs/components/${page}.md`)).toContain(
      read(`apps/playground/src/shiki-lines/${file}`),
    )
  })

  it.each([
    ['line feeds', source],
    ['carriage returns', source.replaceAll('\n', '\r\n')],
    ['no final line break', source.trimEnd()],
    ['blank lines at the end', `${source}\n\n`],
  ])(
    'keeps the text of every line in a code block with %s',
    async (_, code) => {
      const wrapper = mount(HighlightedCode, { props: { code } })
      const element = wrapper.element as Element
      const plain = codeLines(element)
      expect(plain).toEqual(code.replace(/\r?\n$/, '').split(/\r?\n/))
      expect(tokenCount(element)).toBe(0)

      await vi.waitFor(() => {
        expect(tokenCount(element)).toBeGreaterThan(5)
      })
      expect(codeLines(element)).toEqual(plain)
      expect(element.querySelector('script')).toBeNull()
      wrapper.unmount()
    },
  )

  it('gives a diff the same tokens as a code block', async () => {
    const diff = mount(HighlightedDiff, {
      props: { before: source, after: edited },
    })
    const code = mount(HighlightedCode, { props: { code: edited } })
    const diffElement = diff.element as Element
    const codeElement = code.element as Element
    // The removed first line, then the lines of the new text.
    const plain = lineTexts(diffElement, 'text')
    expect(plain).toEqual([
      ...source.split('\n').slice(0, 1),
      ...edited.split('\n').slice(0, 4),
    ])

    const tokensPerLine = (root: ParentNode, part: string) =>
      [...root.querySelectorAll(`[data-part="${part}"]`)].map((line) =>
        [...line.querySelectorAll<HTMLElement>('[style*="--shiki-light"]')].map(
          (token) => [token.textContent, token.style.cssText],
        ),
      )
    await vi.waitFor(() => {
      const [removed, added] = tokensPerLine(diffElement, 'text')
      expect(removed?.length).toBeGreaterThan(1)
      expect(added?.length).toBeGreaterThan(1)
      expect(tokenCount(codeElement)).toBeGreaterThan(1)
    })
    expect(lineTexts(diffElement, 'text')).toEqual(plain)
    expect(tokensPerLine(diffElement, 'text').slice(1)).toEqual(
      tokensPerLine(codeElement, 'line'),
    )
    diff.unmount()
    code.unmount()
  })

  it('keeps the text of every line in a diff with mixed line endings', async () => {
    const diff = mount(HighlightedDiff, {
      props: {
        before: 'const a = 1\rconst b = 2\r\n\r\rconst c = 3\n',
        after: 'const a = 1\rlet b = 2\n\n\nconst c = 3\r',
      },
    })
    const element = diff.element as Element
    const plain = lineTexts(element, 'text')
    expect(plain).toEqual([
      'const a = 1',
      'const b = 2',
      'let b = 2',
      '',
      '',
      'const c = 3',
    ])
    await vi.waitFor(() => {
      for (const line of element.querySelectorAll('[data-part="text"]')) {
        if (line.textContent) expect(tokenCount(line)).toBeGreaterThan(1)
      }
    })
    expect(lineTexts(element, 'text')).toEqual(plain)
    diff.unmount()
  })

  it('never shows tokens of an earlier text, also when they arrive last', async () => {
    const wrapper = mount(HighlightedCode, { props: { code: source } })
    const element = wrapper.element as Element
    await vi.waitFor(() => {
      expect(tokenCount(element)).toBeGreaterThan(5)
    })

    // The next highlighting run waits until the test lets it go.
    let release: (() => void) | undefined
    const gate = new Promise<void>((resolve) => {
      release = resolve
    })
    const { codeToTokens: run } = await vi.importActual<typeof Shiki>('shiki')
    highlight.mockImplementationOnce(async (...args) => {
      await gate
      return run(...args)
    })
    await wrapper.setProps({ code: 'let slow = 1' })
    expect(codeLines(element)).toEqual(['let slow = 1'])
    expect(tokenCount(element)).toBe(0)

    await wrapper.setProps({ code: 'let fast = 2' })
    await vi.waitFor(() => {
      expect(tokenCount(element)).toBeGreaterThan(1)
    })
    release?.()
    await highlight.mock.results[1]?.value
    await nextTick()
    expect(codeLines(element)).toEqual(['let fast = 2'])
    expect(tokenCount(element)).toBeGreaterThan(1)
    wrapper.unmount()
  })

  it('hydrates plain lines from the server and colors them after', async () => {
    const both = defineComponent({
      setup: () => () => [
        h(HighlightedCode, { code: source }),
        h(HighlightedDiff, { before: source, after: edited }),
      ],
    })
    await expectSsrHydration(both, {
      assertServerHtml(html) {
        expect(highlight).not.toHaveBeenCalled()
        expect(html).toContain('&lt;script&gt;')
        expect(html).not.toContain('<script>')
        expect(html).not.toContain('--shiki')
      },
      async assertHydrated(container) {
        const plain = lineTexts(container, 'text')
        await vi.waitFor(() => {
          expect(tokenCount(container)).toBeGreaterThan(20)
        })
        expect(lineTexts(container, 'text')).toEqual(plain)
      },
    })
  })
})
