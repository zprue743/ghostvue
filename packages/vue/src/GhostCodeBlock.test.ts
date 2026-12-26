import { mount, type VueWrapper } from '@vue/test-utils'
import { createCommentVNode, defineComponent, h, nextTick, ref } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'

import GhostCodeBlock from './GhostCodeBlock.vue'
import type {
  GhostCodeBlockCopySettledEvent,
  GhostCodeBlockExposed,
} from './ghost-code-block'

const SAMPLE = 'const a = 1\nconst b = 2\nconst c = 3\nconst d = 4\n'

/** Pre-rendered highlighter output, used verbatim as slot fixtures. */
const HIGHLIGHTER_OUTPUT = {
  // codeToHtml(code, { lang: 'ts', theme: 'github-light', structure: 'inline' })
  shiki:
    '<span style="color:#D73A49">const</span><span style="color:#24292E"> a </span><span style="color:#D73A49">=</span><span style="color:#005CC5"> 1</span><br><span style="color:#D73A49">const</span><span style="color:#24292E"> b </span><span style="color:#D73A49">=</span><span style="color:#005CC5"> 2</span>',
  // Prism.highlight(code, Prism.languages.javascript, 'javascript')
  prism:
    '<span class="token keyword">const</span> a <span class="token operator">=</span> <span class="token number">1</span>\n<span class="token keyword">const</span> b <span class="token operator">=</span> <span class="token number">2</span>',
  // hljs.highlight(code, { language: 'javascript' }).value
  hljs: '<span class="hljs-keyword">const</span> a = <span class="hljs-number">1</span>\n<span class="hljs-keyword">const</span> b = <span class="hljs-number">2</span>',
} as const

const FAILED_TEXT =
  "Copy failed. The code is now selected; copy it with Ctrl+C, ⌘C, or your device's Copy menu."

const mounted: Pick<VueWrapper, 'unmount'>[] = []

function mountBlock(
  props: Record<string, unknown> = {},
  options: {
    slots?: Record<string, unknown>
    attrs?: Record<string, unknown>
  } = {},
) {
  const wrapper = mount(GhostCodeBlock, {
    props: { code: SAMPLE, ...props },
    slots: options.slots as never,
    attrs: options.attrs ?? {},
    attachTo: document.body,
  })
  mounted.push(wrapper)
  return wrapper
}

function installClipboard(writeText: (text: string) => Promise<void>): void {
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText },
  })
}

function deferredClipboard() {
  const pending: { resolve: () => void; reject: (error: unknown) => void }[] =
    []
  const writeText = vi.fn<(text: string) => Promise<void>>(
    () =>
      new Promise<void>((resolve, reject) => {
        pending.push({ resolve, reject })
      }),
  )
  installClipboard(writeText)
  return { writeText, pending }
}

async function flush(): Promise<void> {
  for (let index = 0; index < 5; index += 1) await Promise.resolve()
  await nextTick()
}

/** Dispatches a native copy event the way a browser does: on the focused element. */
function dispatchCopy(target: Element): {
  data: string | undefined
  prevented: boolean
} {
  const result: { data: string | undefined; prevented: boolean } = {
    data: undefined,
    prevented: false,
  }
  const event = new Event('copy', { bubbles: true, cancelable: true })
  Object.defineProperty(event, 'clipboardData', {
    value: {
      setData: (_type: string, value: string) => {
        result.data = value
      },
    },
  })
  target.dispatchEvent(event)
  result.prevented = event.defaultPrevented
  return result
}

function stubHorizontalOverflow(element: Element): void {
  Object.defineProperties(element, {
    scrollWidth: { configurable: true, value: 600 },
    clientWidth: { configurable: true, value: 300 },
  })
}

function stubVerticalOverflow(element: Element, excess: number): void {
  Object.defineProperties(element, {
    scrollHeight: { configurable: true, value: 200 + excess },
    clientHeight: { configurable: true, value: 200 },
  })
}

async function flushFrames(): Promise<void> {
  await Promise.resolve()
  await vi.runOnlyPendingTimersAsync()
  await nextTick()
}

afterEach(() => {
  while (mounted.length > 0) mounted.pop()?.unmount()
  Reflect.deleteProperty(navigator, 'clipboard')
  window.getSelection()?.removeAllRanges()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('GhostCodeBlock content', () => {
  it('renders code as escaped text when the default slot is absent', () => {
    const wrapper = mountBlock({ code: '<b>bold</b>' })
    const code = wrapper.get('[data-part="code"]')
    expect(code.text()).toBe('<b>bold</b>')
    expect(code.find('b').exists()).toBe(false)
  })

  it('treats comment-only and whitespace-only slots as empty', () => {
    const commentOnly = mountBlock(
      { code: 'plain' },
      { slots: { default: () => [createCommentVNode('v-if', true)] } },
    )
    expect(commentOnly.get('[data-part="code"]').text()).toBe('plain')

    const whitespace = mountBlock(
      { code: 'plain' },
      { slots: { default: () => '   \n  ' } },
    )
    expect(whitespace.get('[data-part="code"]').element.textContent).toBe(
      'plain',
    )
  })

  it('switches from code to slot markup when an async highlighter resolves', async () => {
    const html = ref<string | null>(null)
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(
            GhostCodeBlock,
            { code: 'const a = 1' },
            {
              default: () =>
                html.value ? [h('span', { innerHTML: html.value })] : [],
            },
          ),
      }),
    )
    mounted.push(wrapper)
    expect(wrapper.get('[data-part="code"]').text()).toBe('const a = 1')
    html.value = '<span class="hljs-keyword">const</span> a = 1'
    await nextTick()
    expect(wrapper.find('.hljs-keyword').exists()).toBe(true)
  })

  it.each(Object.entries(HIGHLIGHTER_OUTPUT))(
    'renders %s output inside <code data-part="code"> unchanged',
    (_name, html) => {
      const wrapper = mountBlock(
        { code: 'const a = 1\nconst b = 2', language: 'js' },
        { slots: { default: () => h('span', { innerHTML: html }) } },
      )
      const code = wrapper.get(
        'pre[data-part="viewport"] > code[data-part="code"]',
      )
      expect(code.element.firstElementChild?.innerHTML).toBe(html)
      expect(code.attributes('translate')).toBe('no')
      expect(code.classes()).toContain('language-js')
      expect(code.find('pre').exists()).toBe(false)
    },
  )

  it('omits the language class without a language', () => {
    const wrapper = mountBlock()
    expect(
      wrapper.get('[data-part="code"]').attributes('class'),
    ).toBeUndefined()
    expect(
      wrapper.get('[data-part="root"]').attributes('data-language'),
    ).toBeUndefined()
  })

  it('warns in development when the slot contains a <pre>', async () => {
    vi.useFakeTimers()
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    mountBlock(
      {},
      {
        slots: {
          default: () =>
            h('span', { innerHTML: '<pre class="shiki"><code>x</code></pre>' }),
        },
      },
    )
    await flushFrames()
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('GHOST035'))
  })

  it('does not warn for phrasing slot content', async () => {
    vi.useFakeTimers()
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    mountBlock({}, { slots: { default: () => h('span', 'x') } })
    await flushFrames()
    expect(warn).not.toHaveBeenCalled()
  })
})

describe('GhostCodeBlock header', () => {
  it.each([
    ['title', { title: 'app.ts', copyable: false }, {}],
    ['title slot', { copyable: false }, { title: () => 'app.ts' }],
    ['language', { language: 'ts', copyable: false }, {}],
    [
      'actions slot',
      { copyable: false },
      { actions: () => h('a', { href: '#' }, 'Open') },
    ],
    ['copyable', {}, {}],
  ])('renders the header and status region for %s', (_name, props, slots) => {
    const wrapper = mountBlock(props, { slots })
    expect(wrapper.find('[data-part="header"]').exists()).toBe(true)
    expect(
      wrapper.find('[data-part="header"] > [data-part="status"]').exists(),
    ).toBe(true)
  })

  it('renders no header when nothing applies', () => {
    const wrapper = mountBlock({ copyable: false })
    expect(wrapper.find('[data-part="header"]').exists()).toBe(false)
    expect(wrapper.find('[data-part="status"]').exists()).toBe(false)
  })

  it('exposes the language label with and without a title', () => {
    const withTitle = mountBlock({ title: 'Terminal', language: 'sh' })
    expect(withTitle.get('[data-part="language"]').text()).toBe('sh')
    expect(
      withTitle.get('[data-part="language"]').attributes('aria-hidden'),
    ).toBeUndefined()
    const alone = mountBlock({ language: 'sh' })
    expect(alone.get('[data-part="language"]').text()).toBe('sh')
    expect(alone.get('[data-part="root"]').attributes('data-language')).toBe(
      'sh',
    )
  })

  it('names the copy button from the title and keeps its text "Copy"', () => {
    const titled = mountBlock({ title: 'app.ts' })
    const button = titled.get('button[data-part="copy"]')
    expect(button.attributes('type')).toBe('button')
    expect(button.attributes('aria-label')).toBe('Copy app.ts')
    expect(button.text()).toBe('Copy')
    expect(button.attributes('aria-pressed')).toBeUndefined()

    const untitled = mountBlock()
    expect(
      untitled.get('button[data-part="copy"]').attributes('aria-label'),
    ).toBe('Copy code')
  })

  it('uses message overrides, including function-valued labels', () => {
    const wrapper = mountBlock({ title: 'app.ts' }, {})
    expect(wrapper.get('[data-part="copy"]').text()).toBe('Copy')
    const custom = mountBlock({
      title: 'app.ts',
      messages: {
        copy: 'Kopieren',
        copyLabel: (title?: string) => `Kopieren ${title ?? ''}`,
      },
    })
    expect(custom.get('[data-part="copy"]').text()).toBe('Kopieren')
    expect(custom.get('[data-part="copy"]').attributes('aria-label')).toBe(
      'Kopieren app.ts',
    )
  })

  it('replaces the visible copy content with the copy slot and keeps the name', () => {
    const wrapper = mountBlock(
      { title: 'app.ts' },
      {
        slots: {
          copy: ({ state }: { state: string }) =>
            h('svg', { 'aria-hidden': 'true', 'data-copy-state': state }),
        },
      },
    )
    const button = wrapper.get('[data-part="copy"]')
    expect(button.find('svg').attributes('data-copy-state')).toBe('idle')
    expect(button.attributes('aria-label')).toBe('Copy app.ts')
  })

  it('replaces the title text with the title slot', () => {
    const wrapper = mountBlock(
      { title: 'app.ts' },
      {
        slots: { title: () => [h('svg', { 'aria-hidden': 'true' }), 'app.ts'] },
      },
    )
    expect(wrapper.find('[data-part="title"] svg').exists()).toBe(true)
  })
})

describe('GhostCodeBlock copy', () => {
  it('writes code, announces "Copied" and keeps the visible text and name', async () => {
    const writeText = vi.fn<(text: string) => Promise<void>>(() =>
      Promise.resolve(),
    )
    installClipboard(writeText)
    const wrapper = mountBlock({ title: 'app.ts' })
    const button = wrapper.get('[data-part="copy"]')

    await button.trigger('click')
    // The write starts inside the click handler, before any await.
    expect(writeText).toHaveBeenCalledExactlyOnceWith(SAMPLE)
    await flush()

    expect(button.attributes('data-state')).toBe('copied')
    expect(button.text()).toBe('Copy')
    expect(button.attributes('aria-label')).toBe('Copy app.ts')
    expect(button.attributes('aria-label')).toContain(button.text())
    const status = wrapper.get('[data-part="status"]')
    expect(status.attributes('data-state')).toBe('copied')
    expect(status.attributes('role')).toBe('status')
    expect(status.attributes('aria-live')).toBe('polite')
    expect(status.attributes('aria-atomic')).toBe('true')
    expect(status.text()).toBe('Copied')
    expect(status.attributes('style')).toContain('position: absolute')
  })

  it('re-announces an equal message in a new keyed child', async () => {
    installClipboard(() => Promise.resolve())
    const wrapper = mountBlock()
    const button = wrapper.get('[data-part="copy"]')
    await button.trigger('click')
    await flush()
    const first = wrapper.get('[data-part="status"] > span').element
    await button.trigger('click')
    await flush()
    const second = wrapper.get('[data-part="status"] > span').element
    expect(second.textContent).toBe('Copied')
    expect(second).not.toBe(first)
  })

  it('writes copyText instead of code and emits copySettled for the latest request only', async () => {
    const { writeText, pending } = deferredClipboard()
    const wrapper = mountBlock({ code: '$ pnpm dev', copyText: 'pnpm dev' })
    const button = wrapper.get('[data-part="copy"]')

    await button.trigger('click')
    await button.trigger('click')
    expect(writeText.mock.calls).toEqual([['pnpm dev'], ['pnpm dev']])

    pending[1]?.resolve()
    await flush()
    pending[0]?.reject(new Error('late'))
    await flush()

    const events = wrapper.emitted('copySettled') as [
      GhostCodeBlockCopySettledEvent,
    ][]
    expect(events).toEqual([[{ text: 'pnpm dev', ok: true }]])
    expect(button.attributes('data-state')).toBe('copied')
  })

  it('retires a pending write when code or copyText changes', async () => {
    const { pending } = deferredClipboard()
    const wrapper = mountBlock({ code: 'old source' })
    const button = wrapper.get('[data-part="copy"]')

    await button.trigger('click')
    await wrapper.setProps({ code: 'new source' })
    pending[0]?.reject(new Error('denied'))
    await flush()

    // No selection, no listener answering Ctrl+C with the old text, no
    // failure announced for a sample that is gone.
    expect(window.getSelection()?.toString()).toBe('')
    expect(dispatchCopy(button.element)).toEqual({
      data: undefined,
      prevented: false,
    })
    expect(button.attributes('data-state')).toBe('idle')
    expect(wrapper.get('[data-part="status"]').text()).toBe('')
    expect(wrapper.emitted('copySettled')).toBeUndefined()

    // copyText changing while a write is pending retires it too.
    await button.trigger('click')
    await wrapper.setProps({ copyText: 'new copy text' })
    pending[1]?.reject(new Error('denied'))
    await flush()
    expect(dispatchCopy(button.element).data).toBeUndefined()

    await button.trigger('click')
    pending[2]?.reject(new Error('denied'))
    await flush()
    // The next failed copy falls back with the current text.
    expect(dispatchCopy(button.element).data).toBe('new copy text')
  })

  it('keeps a native @copy listener for the DOM event on the root', () => {
    const onCopy = vi.fn()
    const wrapper = mountBlock({}, { attrs: { onCopy } })
    dispatchCopy(wrapper.get('[data-part="code"]').element)
    expect(onCopy).toHaveBeenCalledTimes(1)
    expect(onCopy.mock.calls[0]?.[0]).toBeInstanceOf(Event)
  })

  it('on failure shows the message, selects the code and keeps focus on the button', async () => {
    const wrapper = mountBlock({ code: 'line 1\nline 2' })
    const button = wrapper.get('[data-part="copy"]')
    ;(button.element as HTMLButtonElement).focus()

    await button.trigger('click')
    await flush()

    const status = wrapper.get('[data-part="status"]')
    expect(status.attributes('data-state')).toBe('failed')
    expect(button.attributes('data-state')).toBe('failed')
    expect(status.text()).toBe(FAILED_TEXT)
    expect(status.attributes('style')).toBeUndefined()
    expect(window.getSelection()?.toString()).toBe('line 1\nline 2')
    expect(document.activeElement).toBe(button.element)
    expect(wrapper.emitted('copySettled')).toEqual([
      [{ text: 'line 1\nline 2', ok: false }],
    ])
  })

  it('after a failure, a copy event on the focused button receives copyText ?? code', async () => {
    const wrapper = mountBlock(
      { code: '$ make', copyText: 'make' },
      {
        slots: {
          default: () => [h('span', { class: 'prompt' }, '$ '), 'make'],
        },
      },
    )
    const button = wrapper.get('[data-part="copy"]')
    await button.trigger('click')
    await flush()

    const copied = dispatchCopy(button.element)
    expect(copied).toEqual({ data: 'make', prevented: true })
  })

  it('removes a settled fallback and its failure state when copyText changes', async () => {
    const wrapper = mountBlock({ code: '$ make', copyText: 'make' })
    const button = wrapper.get('[data-part="copy"]')
    await button.trigger('click')
    await flush()
    expect(dispatchCopy(button.element).data).toBe('make')

    // The selection still covers the same rendered code, but the copy text
    // is new: Ctrl+C must not answer with the old value.
    await wrapper.setProps({ copyText: 'make all' })
    expect(window.getSelection()?.toString()).toBe('$ make')
    expect(dispatchCopy(button.element)).toEqual({
      data: undefined,
      prevented: false,
    })
    expect(button.attributes('data-state')).toBe('idle')
    expect(wrapper.get('[data-part="status"]').text()).toBe('')

    // The next failed copy falls back with the current text.
    await button.trigger('click')
    await flush()
    expect(dispatchCopy(button.element).data).toBe('make all')
  })

  it('leaves a copy event alone when the selection no longer covers the code', async () => {
    const wrapper = mountBlock({ title: 'notes.txt' })
    const button = wrapper.get('[data-part="copy"]')
    await button.trigger('click')
    await flush()

    // Select the title instead; selectionchange removes the listener.
    const range = document.createRange()
    range.selectNodeContents(wrapper.get('[data-part="title"]').element)
    window.getSelection()?.removeAllRanges()
    window.getSelection()?.addRange(range)
    expect(dispatchCopy(button.element)).toEqual({
      data: undefined,
      prevented: false,
    })

    document.dispatchEvent(new Event('selectionchange'))
    // Re-selecting the code by hand no longer reaches the removed listener.
    range.selectNodeContents(wrapper.get('[data-part="code"]').element)
    window.getSelection()?.removeAllRanges()
    window.getSelection()?.addRange(range)
    expect(dispatchCopy(button.element)).toEqual({
      data: undefined,
      prevented: false,
    })
  })

  it('removes the document listener on the next copy and on unmount', async () => {
    const removeSpy = vi.spyOn(document, 'removeEventListener')
    const wrapper = mountBlock()
    const button = wrapper.get('[data-part="copy"]')
    await button.trigger('click')
    await flush()

    installClipboard(() => Promise.resolve())
    await button.trigger('click')
    expect(removeSpy).toHaveBeenCalledWith('copy', expect.any(Function))
    await flush()
    expect(dispatchCopy(button.element).data).toBeUndefined()

    Reflect.deleteProperty(navigator, 'clipboard')
    await button.trigger('click')
    await flush()
    expect(dispatchCopy(button.element).data).toBe(SAMPLE)
    removeSpy.mockClear()
    wrapper.unmount()
    mounted.splice(mounted.indexOf(wrapper), 1)
    expect(removeSpy).toHaveBeenCalledWith('copy', expect.any(Function))
  })

  it('a custom copy control in actions with copyable=false is announced', async () => {
    const wrapper = mountBlock(
      { copyable: false, title: 'app.ts' },
      {
        slots: {
          actions: ({
            copy,
            state,
          }: {
            copy: () => Promise<boolean>
            state: string
          }) =>
            h(
              'button',
              {
                type: 'button',
                class: 'mine',
                'data-mine': state,
                onClick: () => void copy(),
              },
              'Copy app.ts',
            ),
        },
      },
    )
    expect(wrapper.find('button[data-part="copy"]').exists()).toBe(false)
    installClipboard(() => Promise.resolve())
    await wrapper.get('.mine').trigger('click')
    await flush()
    expect(wrapper.get('[data-part="status"]').text()).toBe('Copied')
    expect(wrapper.get('.mine').attributes('data-mine')).toBe('copied')

    Reflect.deleteProperty(navigator, 'clipboard')
    await wrapper.get('.mine').trigger('click')
    await flush()
    expect(wrapper.get('[data-part="status"]').text()).toBe(FAILED_TEXT)
  })

  it('exposed copy() matches the button; element is the root after mount', async () => {
    const writeText = vi.fn<(text: string) => Promise<void>>(() =>
      Promise.resolve(),
    )
    installClipboard(writeText)
    const wrapper = mountBlock({ copyText: 'exposed' })
    const exposed = wrapper.vm as unknown as GhostCodeBlockExposed
    expect(exposed.element).toBe(wrapper.get('[data-part="root"]').element)
    await expect(exposed.copy()).resolves.toBe(true)
    await flush()
    expect(writeText).toHaveBeenCalledWith('exposed')
    expect(wrapper.get('[data-part="copy"]').attributes('data-state')).toBe(
      'copied',
    )
  })

  it('exposes element as null after unmount', () => {
    const wrapper = mount(GhostCodeBlock, { props: { code: 'x' } })
    const exposed = wrapper.vm as unknown as GhostCodeBlockExposed
    expect(exposed.element).toBeInstanceOf(HTMLElement)
    wrapper.unmount()
    expect(exposed.element).toBeNull()
  })
})

describe('GhostCodeBlock viewport', () => {
  it('is ltr, scrolls horizontally, and has no role or tabindex before overflow', () => {
    const wrapper = mountBlock({ title: 'app.ts' })
    const viewport = wrapper.get('pre[data-part="viewport"]')
    expect(viewport.attributes('dir')).toBe('ltr')
    expect((viewport.element as HTMLElement).style.overflowX).toBe('auto')
    expect(viewport.attributes('tabindex')).toBeUndefined()
    expect(viewport.attributes('role')).toBeUndefined()
    expect(viewport.attributes('data-overflow')).toBe('none')
  })

  it('becomes a region named by the title element when it overflows', async () => {
    vi.useFakeTimers()
    const wrapper = mountBlock({ title: 'app.ts' })
    const viewport = wrapper.get('[data-part="viewport"]')
    stubHorizontalOverflow(viewport.element)
    await flushFrames()

    const titleId = wrapper.get('[data-part="title"]').attributes('id')
    expect(viewport.attributes('data-overflow')).toBe('horizontal')
    expect(viewport.attributes('tabindex')).toBe('0')
    expect(viewport.attributes('role')).toBe('region')
    expect(viewport.attributes('aria-labelledby')).toBe(titleId)
    expect(viewport.attributes('aria-label')).toBeUndefined()
  })

  it('becomes a named region when only its height is limited', async () => {
    vi.useFakeTimers()
    const wrapper = mountBlock({ title: 'build.log' })
    const viewport = wrapper.get('[data-part="viewport"]')
    stubVerticalOverflow(viewport.element, 300)
    await flushFrames()

    expect(viewport.attributes('data-overflow')).toBe('vertical')
    expect(viewport.attributes('tabindex')).toBe('0')
    expect(viewport.attributes('role')).toBe('region')
    expect(viewport.attributes('aria-labelledby')).toBe(
      wrapper.get('[data-part="title"]').attributes('id'),
    )
  })

  it('reports overflow in both directions', async () => {
    vi.useFakeTimers()
    const wrapper = mountBlock()
    const viewport = wrapper.get('[data-part="viewport"]')
    stubHorizontalOverflow(viewport.element)
    stubVerticalOverflow(viewport.element, 300)
    await flushFrames()
    expect(viewport.attributes('data-overflow')).toBe('both')
    expect(viewport.attributes('tabindex')).toBe('0')
  })

  // Glyphs taller than a tight line overhang their box by a pixel or two.
  it.each([
    ['20px', 5, 'none'],
    ['20px', 6, 'vertical'],
    ['normal', 4, 'none'],
    ['normal', 6, 'vertical'],
  ])(
    'with line height %s, %i px of extra height is %s',
    async (lineHeight, excess, overflow) => {
      vi.useFakeTimers()
      const wrapper = mountBlock()
      const viewport = wrapper.get('[data-part="viewport"]')
      const element = viewport.element as HTMLElement
      element.style.fontSize = '16px'
      element.style.lineHeight = lineHeight
      stubVerticalOverflow(element, excess)
      await flushFrames()
      expect(viewport.attributes('data-overflow')).toBe(overflow)
      expect(viewport.attributes('tabindex')).toBe(
        overflow === 'none' ? undefined : '0',
      )
    },
  )

  it('wraps long lines and measures again when wrap changes', async () => {
    vi.useFakeTimers()
    const wrapper = mountBlock()
    const viewport = wrapper.get('[data-part="viewport"]')
    const element = viewport.element as HTMLElement
    expect(wrapper.attributes('data-wrap')).toBeUndefined()
    expect(element.style.whiteSpace).toBe('')
    stubHorizontalOverflow(element)
    await flushFrames()
    expect(viewport.attributes('tabindex')).toBe('0')

    await wrapper.setProps({ wrap: true })
    expect(wrapper.attributes('data-wrap')).toBe('')
    expect(element.style.whiteSpace).toBe('pre-wrap')
    expect(element.style.overflowWrap).toBe('anywhere')
    expect(element.style.overflowX).toBe('auto')
    Object.defineProperty(element, 'scrollWidth', {
      configurable: true,
      value: 300,
    })
    await flushFrames()
    expect(viewport.attributes('data-overflow')).toBe('none')
    expect(viewport.attributes('tabindex')).toBeUndefined()

    await wrapper.setProps({ wrap: false })
    stubHorizontalOverflow(element)
    await flushFrames()
    expect(wrapper.attributes('data-wrap')).toBeUndefined()
    expect(element.style.whiteSpace).toBe('')
    expect(viewport.attributes('data-overflow')).toBe('horizontal')
  })

  it('is named by a title slot alone', async () => {
    vi.useFakeTimers()
    const wrapper = mountBlock({}, { slots: { title: () => 'Terminal' } })
    const viewport = wrapper.get('[data-part="viewport"]')
    stubHorizontalOverflow(viewport.element)
    await flushFrames()
    expect(viewport.attributes('aria-labelledby')).toBe(
      wrapper.get('[data-part="title"]').attributes('id'),
    )
  })

  it.each([
    [undefined, 'Code'],
    ['ts', 'ts code'],
  ])(
    'falls back to aria-label from regionLabel(%s)',
    async (language, name) => {
      vi.useFakeTimers()
      const wrapper = mountBlock(language ? { language } : {})
      const viewport = wrapper.get('[data-part="viewport"]')
      stubHorizontalOverflow(viewport.element)
      await flushFrames()
      expect(viewport.attributes('aria-label')).toBe(name)
      expect(viewport.attributes('aria-labelledby')).toBeUndefined()
    },
  )

  it('is not a tab stop when the slot holds a link', async () => {
    vi.useFakeTimers()
    const wrapper = mountBlock(
      {},
      { slots: { default: () => h('a', { href: '#docs' }, 'docs') } },
    )
    const viewport = wrapper.get('[data-part="viewport"]')
    stubHorizontalOverflow(viewport.element)
    await flushFrames()
    expect(viewport.attributes('data-overflow')).toBe('horizontal')
    expect(viewport.attributes('tabindex')).toBeUndefined()
    expect(viewport.attributes('role')).toBeUndefined()
  })

  it.each([
    [
      'class',
      (token: HTMLElement) => {
        token.classList.add('wide')
      },
    ],
    [
      'style',
      (token: HTMLElement) => {
        token.style.paddingInlineEnd = '40em'
      },
    ],
  ])(
    'remeasures when a slot token %s changes without a resize',
    async (_attribute, restyle) => {
      vi.useFakeTimers()
      const wrapper = mountBlock(
        {},
        { slots: { default: () => h('span', { class: 'token' }, 'const') } },
      )
      const viewport = wrapper.get('[data-part="viewport"]')
      await flushFrames()
      expect(viewport.attributes('data-overflow')).toBe('none')

      stubHorizontalOverflow(viewport.element)
      restyle(wrapper.get('.token').element as HTMLElement)
      await flushFrames()
      expect(viewport.attributes('data-overflow')).toBe('horizontal')
      expect(viewport.attributes('tabindex')).toBe('0')
    },
  )
})

describe('GhostCodeBlock web font loads', () => {
  /*
   * jsdom has no FontFaceSet, so a plain EventTarget stands in for
   * `document.fonts`; the composable only listens for `loadingdone`.
   */
  function stubFontSet(): EventTarget {
    const fonts = new EventTarget()
    Object.defineProperty(document, 'fonts', {
      configurable: true,
      value: fonts,
    })
    return fonts
  }

  afterEach(() => {
    Reflect.deleteProperty(document, 'fonts')
  })

  it('remeasures when a font load changes glyph widths without a resize', async () => {
    vi.useFakeTimers()
    const fonts = stubFontSet()
    const wrapper = mountBlock({ title: 'app.ts' })
    const viewport = wrapper.get('[data-part="viewport"]')
    await flushFrames()
    expect(viewport.attributes('data-overflow')).toBe('none')
    expect(viewport.attributes('role')).toBeUndefined()

    // The wider face now overflows; nothing in the subtree mutated.
    stubHorizontalOverflow(viewport.element)
    fonts.dispatchEvent(new Event('loadingdone'))
    await flushFrames()
    expect(viewport.attributes('data-overflow')).toBe('horizontal')
    expect(viewport.attributes('tabindex')).toBe('0')
    expect(viewport.attributes('role')).toBe('region')

    // And back: a narrower face stops the overflow and drops the tab stop.
    Object.defineProperty(viewport.element, 'scrollWidth', {
      configurable: true,
      value: 300,
    })
    fonts.dispatchEvent(new Event('loadingdone'))
    await flushFrames()
    expect(viewport.attributes('data-overflow')).toBe('none')
    expect(viewport.attributes('tabindex')).toBeUndefined()
    expect(viewport.attributes('role')).toBeUndefined()
  })

  it('removes the font listener on unmount', async () => {
    vi.useFakeTimers()
    const fonts = stubFontSet()
    const add = vi.spyOn(fonts, 'addEventListener')
    const remove = vi.spyOn(fonts, 'removeEventListener')
    const wrapper = mountBlock()
    await flushFrames()
    expect(add).toHaveBeenCalledWith('loadingdone', expect.any(Function))
    const listener = add.mock.calls[0]?.[1]

    wrapper.unmount()
    mounted.splice(mounted.indexOf(wrapper), 1)
    expect(remove).toHaveBeenCalledWith('loadingdone', listener)

    const frame = vi.spyOn(window, 'requestAnimationFrame')
    fonts.dispatchEvent(new Event('loadingdone'))
    expect(frame).not.toHaveBeenCalled()
  })

  it('mounts without a FontFaceSet', async () => {
    vi.useFakeTimers()
    expect('fonts' in document).toBe(false)
    const wrapper = mountBlock()
    await flushFrames()
    expect(
      wrapper.get('[data-part="viewport"]').attributes('data-overflow'),
    ).toBe('none')
  })
})

describe('GhostCodeBlock fold', () => {
  const twelve = Array.from(
    { length: 12 },
    (_, index) => `line ${String(index + 1)}`,
  ).join('\n')

  it.each([
    ['unset', {}],
    ['the sample fits', { foldLines: 12 }],
  ])('is inactive when foldLines is %s', (_name, props) => {
    const wrapper = mountBlock({ code: twelve, ...props })
    expect(wrapper.find('[data-part="fold-toggle"]').exists()).toBe(false)
    expect(
      wrapper.get('[data-part="root"]').attributes('data-fold'),
    ).toBeUndefined()
    const code = wrapper.get('[data-part="code"]')
    expect(code.attributes('style')).toBeUndefined()
    expect(code.attributes('data-state')).toBeUndefined()
  })

  it.each([0, -3, 2.5, Number.NaN, Number.POSITIVE_INFINITY])(
    'is inactive and warns for foldLines %s',
    (foldLines) => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const wrapper = mountBlock({ code: twelve, foldLines })
      expect(wrapper.find('[data-part="fold-toggle"]').exists()).toBe(false)
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('GHOST036'))
    },
  )

  it('clips while collapsed and keeps display and the custom property in both states', async () => {
    const wrapper = mountBlock({ code: twelve, foldLines: 5 })
    const root = wrapper.get('[data-part="root"]')
    const code = wrapper.get('[data-part="code"]')
    const toggle = wrapper.get('button[data-part="fold-toggle"]')
    const style = (code.element as HTMLElement).style

    expect(root.attributes('data-fold')).toBe('collapsed')
    expect(code.attributes('data-state')).toBe('collapsed')
    expect(style.display).toBe('block')
    expect(style.getPropertyValue('--ghost-code-block-fold-lines')).toBe('5')
    expect(code.attributes('style')).toContain('max-block-size')
    expect(code.attributes('style')).toContain('overflow-y: clip')
    expect(toggle.attributes('type')).toBe('button')
    expect(toggle.attributes('aria-expanded')).toBeUndefined()
    expect(toggle.attributes('aria-controls')).toBeUndefined()
    expect(toggle.text()).toBe('Show all 12 lines')
    // Clipping only: every line stays in the DOM.
    expect(code.text()).toContain('line 12')

    await toggle.trigger('click')
    expect(root.attributes('data-fold')).toBe('expanded')
    expect(toggle.attributes('data-state')).toBe('expanded')
    expect(toggle.text()).toBe('Show fewer lines')
    expect(style.display).toBe('block')
    expect(style.getPropertyValue('--ghost-code-block-fold-lines')).toBe('5')
    expect(code.attributes('style')).not.toContain('max-block-size')
    expect(code.attributes('style')).not.toContain('overflow-y')
    expect(wrapper.emitted('update:expanded')).toEqual([[true]])
  })

  it('starts expanded from defaultExpanded', () => {
    const wrapper = mountBlock({
      code: twelve,
      foldLines: 5,
      defaultExpanded: true,
    })
    expect(wrapper.get('[data-part="root"]').attributes('data-fold')).toBe(
      'expanded',
    )
  })

  it('in controlled mode emits and waits for the prop', async () => {
    const wrapper = mountBlock({ code: twelve, foldLines: 5, expanded: false })
    await wrapper.get('[data-part="fold-toggle"]').trigger('click')
    expect(wrapper.emitted('update:expanded')).toEqual([[true]])
    expect(wrapper.get('[data-part="root"]').attributes('data-fold')).toBe(
      'collapsed',
    )
    await wrapper.setProps({ expanded: true })
    expect(wrapper.get('[data-part="root"]').attributes('data-fold')).toBe(
      'expanded',
    )
  })

  it('keeps the stored state when code shrinks below the fold and grows back', async () => {
    const wrapper = mountBlock({ code: twelve, foldLines: 5 })
    await wrapper.get('[data-part="fold-toggle"]').trigger('click')
    await wrapper.setProps({ code: 'short' })
    expect(wrapper.find('[data-part="fold-toggle"]').exists()).toBe(false)
    await wrapper.setProps({ code: twelve })
    expect(wrapper.get('[data-part="root"]').attributes('data-fold')).toBe(
      'expanded',
    )
  })

  it('scrolls the toggle into view after collapsing', async () => {
    const wrapper = mountBlock({
      code: twelve,
      foldLines: 5,
      defaultExpanded: true,
    })
    const toggle = wrapper.get('[data-part="fold-toggle"]')
    const scrollIntoView = vi.fn()
    ;(toggle.element as HTMLElement).scrollIntoView = scrollIntoView
    await toggle.trigger('click')
    await nextTick()
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest' })
  })

  it('expands when focus enters clipped content (uncontrolled)', async () => {
    const wrapper = mountBlock(
      { code: twelve, foldLines: 5 },
      { slots: { default: () => [twelve, h('a', { href: '#x' }, 'link')] } },
    )
    ;(wrapper.get('[data-part="code"] a').element as HTMLElement).focus()
    await nextTick()
    expect(wrapper.get('[data-part="root"]').attributes('data-fold')).toBe(
      'expanded',
    )
    expect(wrapper.emitted('update:expanded')).toEqual([[true]])
  })

  it('only emits when focus enters clipped content (controlled)', async () => {
    const wrapper = mountBlock(
      { code: twelve, foldLines: 5, expanded: false },
      { slots: { default: () => [twelve, h('a', { href: '#x' }, 'link')] } },
    )
    ;(wrapper.get('[data-part="code"] a').element as HTMLElement).focus()
    await nextTick()
    expect(wrapper.emitted('update:expanded')).toEqual([[true]])
    expect(wrapper.get('[data-part="root"]').attributes('data-fold')).toBe(
      'collapsed',
    )
  })
})

describe('GhostCodeBlock attributes and ids', () => {
  it('merges class and style and falls attributes through to the root', () => {
    const wrapper = mountBlock(
      { title: 'app.ts' },
      {
        attrs: {
          class: 'sample',
          style: 'margin: 4px',
          'data-testid': 'block',
          id: 'block-1',
        },
      },
    )
    const root = wrapper.get('[data-part="root"]')
    expect(root.classes()).toEqual(['ghost-code-block', 'sample'])
    expect(root.attributes('style')).toContain('margin: 4px')
    expect(root.attributes('data-testid')).toBe('block')
    expect(root.attributes('id')).toBe('block-1')
    // `title` is a prop, never the native tooltip attribute.
    expect(root.attributes('title')).toBeUndefined()
  })

  it('gives each instance a unique title id', () => {
    const wrapper = mount(
      defineComponent({
        setup: () => () => [
          h(GhostCodeBlock, { code: 'a', title: 'a.ts' }),
          h(GhostCodeBlock, { code: 'b', title: 'b.ts' }),
        ],
      }),
    )
    mounted.push(wrapper)
    const ids = wrapper
      .findAll('[data-part="title"]')
      .map((title) => title.attributes('id'))
    expect(ids).toHaveLength(2)
    expect(ids[0]).toBeTruthy()
    expect(ids[0]).not.toBe(ids[1])
  })
})
