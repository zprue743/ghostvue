/** Where the docs site serves the preview app. */
export const THEME_PREVIEW_PATH = '/theme-studio-preview/'

/** The app's views. `themePreviewHash` gives the link to each. */
export const themePreviewViews = [
  { id: 'overview', title: 'Overview' },
  { id: 'billing', title: 'Billing' },
  { id: 'deployments', title: 'Deployments' },
  { id: 'settings', title: 'Settings' },
  { id: 'components', title: 'Components' },
] as const

export type ThemePreviewView = (typeof themePreviewViews)[number]['id']

/**
 * The part of the address that picks a view, such as `#/billing`. The slash
 * keeps it apart from links to a place inside a view, such as `#billing`.
 */
export function themePreviewHash(view: ThemePreviewView): string {
  return `#/${view}`
}

/** The theme that the page around the frame wants the app to show. */
export interface ThemePreviewTheme {
  /** Value for `data-ghost-theme`, such as the `name` given to `defineTheme`. */
  name: string
  /** The theme's stylesheet. Empty for `default`, which the app has itself. */
  css: string
  mode: 'light' | 'dark'
}

/*
 * The two messages between the app and the page that frames it. The app sends
 * `ready` once it listens, also after a reload, and the page answers with the
 * theme. Later changes need no `ready`.
 */
const READY = 'ghostvue-theme-preview:ready'
const THEME = 'ghostvue-theme-preview:theme'

/** How long the app waits for its first theme, in milliseconds. */
const ANSWER_TIMEOUT = 1_000

/**
 * For the page: whether a message says that the app can take a theme. Check
 * also that the message's `source` is the frame's `contentWindow`.
 */
export function isThemePreviewReady(data: unknown): boolean {
  return isMessage(data) && data.type === READY
}

/** For the page: shows a theme in the app inside `frame`. */
export function sendThemeToPreview(
  frame: HTMLIFrameElement,
  theme: ThemePreviewTheme,
): void {
  frame.contentWindow?.postMessage(
    { ...theme, type: THEME },
    window.location.origin,
  )
}

/**
 * For the app: puts each theme it receives on the document, so that dialogs,
 * menus and tooltips, which open in `<body>`, have it too.
 *
 * Calls `start` once, when the app can show itself: with its first theme, or
 * with the default one when it is not in a frame or gets no answer.
 */
export function receivePreviewTheme(start: () => void): void {
  const root = document.documentElement
  const style = document.createElement('style')
  document.head.append(style)

  let started = false
  function startOnce(): void {
    if (started) return
    started = true
    start()
  }

  window.addEventListener('message', ({ data, origin, source }) => {
    // Only the page around the frame, and only when it is on this site.
    if (origin !== window.location.origin || source !== window.parent) return
    if (!isThemeMessage(data)) return
    // As text: a stylesheet cannot add elements or scripts to the page.
    style.textContent = data.css
    root.setAttribute('data-ghost-theme', data.name)
    root.setAttribute('data-ghost-mode', data.mode)
    startOnce()
  })

  if (window.parent === window) {
    startOnce()
    return
  }
  window.parent.postMessage({ type: READY }, window.location.origin)
  window.setTimeout(startOnce, ANSWER_TIMEOUT)
}

type Message = { type?: unknown } & Partial<
  Record<keyof ThemePreviewTheme, unknown>
>

function isMessage(data: unknown): data is Message {
  return typeof data === 'object' && data !== null
}

function isThemeMessage(data: unknown): data is ThemePreviewTheme {
  return (
    isMessage(data) &&
    data.type === THEME &&
    typeof data.name === 'string' &&
    typeof data.css === 'string' &&
    (data.mode === 'light' || data.mode === 'dark')
  )
}
