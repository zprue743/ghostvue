import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'

import { receivePreviewPart } from '../../apps/docs/.vitepress/theme/theme-studio/preview-part'
import {
  isThemePreviewReady,
  receivePreviewTheme,
  sendThemeToPreview,
} from '../../apps/docs/.vitepress/theme/theme-studio/preview-theme'

/*
 * The messages between Theme Studio and its preview app. That a theme reaches
 * the app's dialogs is in tests/e2e/docs-theme-studio-preview.spec.ts.
 */

const theme = {
  name: 'studio',
  css: "[data-ghost-theme='studio'] { --ghost-surface-bg: red; }",
  mode: 'dark',
} as const

/** The message as `sendThemeToPreview` posts it. */
function themeMessage(): unknown {
  const postMessage = vi.fn()
  const frame = document.createElement('iframe')
  Object.defineProperty(frame, 'contentWindow', { value: { postMessage } })
  sendThemeToPreview(frame, theme)
  expect(postMessage).toHaveBeenCalledWith(
    expect.anything(),
    window.location.origin,
  )
  return postMessage.mock.calls[0]?.[0]
}

function receive(data: unknown, from: Partial<MessageEventInit> = {}): void {
  window.dispatchEvent(
    new MessageEvent('message', {
      data,
      origin: window.location.origin,
      source: window.parent,
      ...from,
    }),
  )
}

function shownTheme() {
  const { ghostTheme, ghostMode } = document.documentElement.dataset
  return {
    name: ghostTheme,
    mode: ghostMode,
    css: document.head.querySelector('style')?.textContent,
  }
}

describe('Theme Studio preview messages', () => {
  let starts = 0

  beforeAll(() => {
    receivePreviewTheme(() => {
      starts += 1
    })
  })

  beforeEach(() => {
    receive({ ...(themeMessage() as object), name: 'default', css: '' })
  })

  it('starts once, and at once when it is not in a frame', () => {
    receive(themeMessage())
    expect(starts).toBe(1)
  })

  it('shows the theme that the page around it sends', () => {
    receive(themeMessage())
    expect(shownTheme()).toEqual(theme)
  })

  it('keeps markup in a stylesheet as text', () => {
    const css = '</style><img src="x" onerror="alert(1)">'
    receive({ ...(themeMessage() as object), css })
    expect(shownTheme().css).toBe(css)
    expect(document.querySelector('img')).toBeNull()
  })

  it.each([
    ['another site', { origin: 'https://example.com' }],
    ['another window', { source: null }],
  ])('ignores a theme from %s', (_, from) => {
    const before = shownTheme()
    receive(themeMessage(), from)
    expect(shownTheme()).toEqual(before)
  })

  it.each([
    ['nothing', null],
    ['text', 'studio'],
    ['another message', { ...theme, type: 'other' }],
  ])('ignores %s', (_, data) => {
    const before = shownTheme()
    receive(data)
    expect(shownTheme()).toEqual(before)
  })

  it('ignores a theme with a missing or unknown value', () => {
    const before = shownTheme()
    const message = themeMessage() as object
    receive({ ...message, css: undefined })
    receive({ ...message, mode: 'sepia' })
    expect(shownTheme()).toEqual(before)
  })

  it('tells the ready message from others', () => {
    expect(isThemePreviewReady(themeMessage())).toBe(false)
    expect(isThemePreviewReady(null)).toBe(false)
    expect(isThemePreviewReady({ type: 'ghostvue-theme-preview:ready' })).toBe(
      true,
    )
  })
})

describe('A part that Theme Studio points out in the preview', () => {
  const part = { specimen: 'Button', text: 'solid accent', state: 'active' }
  const marked = () =>
    [...document.querySelectorAll('[data-shown-part]')].map((element) => [
      element.textContent.trim(),
      element.getAttribute('data-visual-state'),
    ])
  let ready = true
  let stop = (): void => undefined

  beforeEach(() => {
    ready = true
    document.body.innerHTML = `
      <section data-specimen="Badge"><button>solid accent</button></section>
      <section data-specimen="Button">
        <button>solid accent</button><button>soft accent</button>
      </section>`
    window.scrollBy = vi.fn()
    stop = receivePreviewPart(() => ready)
  })
  afterEach(() => {
    stop()
    document.body.innerHTML = ''
  })

  function show(shown: object, from?: Partial<MessageEventInit>): void {
    receive({ type: 'ghostvue-theme-preview:show', part: shown }, from)
  }

  it('is marked in its state, until the next one or a press', () => {
    show(part)
    expect(marked()).toEqual([['solid accent', 'active']])
    show({ specimen: 'Button', text: 'soft accent' })
    expect(marked()).toEqual([['soft accent', null]])
    document.dispatchEvent(new Event('pointerdown'))
    expect(marked()).toEqual([])
    expect(document.querySelector('[data-visual-state]')).toBeNull()
  })

  it('waits for the view that has it', async () => {
    ready = false
    show(part)
    expect(marked()).toEqual([])
    ready = true
    await vi.waitFor(() => {
      expect(marked()).toEqual([['solid accent', 'active']])
    })
  })

  it('is not taken from another site or window', () => {
    show(part, { origin: 'https://example.com' })
    show(part, { source: null })
    receive({ type: 'ghostvue-theme-preview:show' })
    expect(marked()).toEqual([])
  })
})
