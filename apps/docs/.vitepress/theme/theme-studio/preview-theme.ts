/** Where the docs site serves the preview app. */
export const THEME_PREVIEW_PATH = '/theme-studio-preview/'

/** The app's views. Each has its own link: `/theme-studio-preview/#billing`. */
export const themePreviewViews = [
  { id: 'overview', title: 'Overview' },
  { id: 'billing', title: 'Billing' },
  { id: 'deployments', title: 'Deployments' },
  { id: 'settings', title: 'Settings' },
  { id: 'components', title: 'Components' },
] as const

export type ThemePreviewView = (typeof themePreviewViews)[number]['id']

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
 */
export function receivePreviewTheme(): void {
  const root = document.documentElement
  const style = document.createElement('style')
  document.head.append(style)

  window.addEventListener('message', ({ data, origin, source }) => {
    // Only the page around the frame, and only when it is on this site.
    if (origin !== window.location.origin || source !== window.parent) return
    if (!isThemeMessage(data)) return
    // As text: a stylesheet cannot add elements or scripts to the page.
    style.textContent = data.css
    root.setAttribute('data-ghost-theme', data.name)
    root.setAttribute('data-ghost-mode', data.mode)
  })

  if (window.parent !== window) {
    window.parent.postMessage({ type: READY }, window.location.origin)
  }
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
