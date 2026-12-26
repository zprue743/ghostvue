import { describePart } from './xray-describe'
import type { GhostXrayPart } from './xray-describe'
import type { GhostDiagnostic } from './ghost-diagnostic'
import { xrayBridge } from './xray-bridge'
import {
  XRAY_LABEL_HEIGHT_PX,
  XRAY_PART_SELECTOR,
  clipToAncestors,
  closestPart,
  createStyleReader,
  deepActiveElement,
  measureParts,
  type XrayRect,
} from './xray-measure'

export interface XrayOverlayOptions {
  /** What turns the overlay off again, such as `Alt+Shift+G`. */
  readonly shortcut: string | undefined
  readonly diagnostics: () => readonly GhostDiagnostic[]
  readonly focusTrap: () => Element | null
}

/** Space around the panel where the pointer already makes it move away. */
const PANEL_MARGIN_PX = 24

/** What moves or restyles a part without changing the document. */
const REDRAW_EVENTS = [
  'scroll',
  'resize',
  'load',
  'transitionstart',
  'transitionend',
  'animationstart',
  'animationend',
  'focusin',
  'focusout',
]

/*
 * Fixed colors, because a theme must not be able to hide them. The white line
 * around each outline keeps it visible on a dark page and on one in its own
 * color.
 */
const LABEL_HEIGHT = `${String(XRAY_LABEL_HEIGHT_PX)}px`
const STYLES = `
  * { box-sizing: border-box; margin: 0; }
  .part, .mark { position: fixed; top: 0; left: 0; }
  .part { outline: 1px dashed #be185d; outline-offset: -1px;
    box-shadow: 0 0 0 1px rgb(255 255 255 / 0.5); }
  .mark { color: #1d4ed8; box-shadow: 0 0 0 5px rgb(255 255 255 / 0.7); }
  .current { outline: 1px dashed #be185d; background: rgb(190 24 93 / 0.12); }
  .focus { outline: 3px solid; }
  .trap { outline: 5px double; }
  .label { position: absolute; top: 0; left: 0; padding: 0 4px;
    height: ${LABEL_HEIGHT}; background: #be185d; color: #fff;
    font: 500 10px/${LABEL_HEIGHT} ui-monospace, monospace;
    white-space: nowrap; }
  .mark .label { top: auto; bottom: 0; background: #1d4ed8; }
  .trap .label { top: 0; right: 0; bottom: auto; left: auto; }
  .panel { position: fixed; bottom: 12px; right: 12px; width: 340px;
    max-width: calc(100vw - 24px); max-height: min(60vh, 560px);
    overflow: auto; padding: 12px; border: 1px solid #52525b;
    border-radius: 8px; background: #18181b; color: #fafafa;
    font: 12px/1.5 ui-sans-serif, system-ui, sans-serif;
    overflow-wrap: anywhere; }
  .panel[data-side='left'] { right: auto; left: 12px; }
  h2 { font: 600 14px/1.4 ui-monospace, monospace; }
  h3 { margin-top: 10px; color: #d4d4d8; font-size: 11px; font-weight: 600; }
  ul { padding: 0; list-style: none; }
  li { margin-top: 2px; }
  code { font-family: ui-monospace, monospace; }
  small { display: block; color: #a1a1aa; font-size: 11px; }
  strong { color: #fca5a5; }
  a { color: #93c5fd; }
  .swatch { display: inline-block; width: 10px; height: 10px;
    margin-inline-end: 4px; border: 1px solid #a1a1aa; vertical-align: -1px; }
  @media (forced-colors: active) {
    .part, .current, .mark { outline-color: Highlight; box-shadow: none; }
    .label { background: Highlight; color: HighlightText; }
  }
`

/** Draws the overlay until the returned function is called. */
export function showXrayOverlay(options: XrayOverlayOptions): () => void {
  const host = document.createElement('div')
  host.setAttribute('aria-hidden', 'true')
  host.setAttribute('data-ghost-xray', '')
  // The page cannot style what is in the shadow root, but it can the host.
  for (const [property, value] of [
    ['all', 'initial'],
    ['position', 'fixed'],
    ['inset', '0'],
    ['z-index', '2147483647'],
    ['direction', 'ltr'],
    ['pointer-events', 'none'],
  ] as const) {
    host.style.setProperty(property, value, 'important')
  }
  const shadow = host.attachShadow({ mode: 'open' })
  // Also allowed by a Content Security Policy that forbids inline styles.
  const sheet = new CSSStyleSheet()
  sheet.replaceSync(STYLES)
  shadow.adoptedStyleSheets = [sheet]

  const outlines = element('div')
  const marks = element('div')
  const panel = element('div', { class: 'panel' })
  // The library's mark for content that is outside of every dialog and menu.
  // It checks the element that was pressed, so the mark has to be in here.
  panel.setAttribute('data-ghost-live', '')
  shadow.append(outlines, marks, panel)

  let current: Element | null = null
  let follows: 'pointer' | 'focus' = 'pointer'
  let pointed: Element | null = null
  let shiftHeld = false
  let isOverPanel = false
  let panelText = ''
  let isPanelStale = true
  let frame: number | undefined

  function schedule(): void {
    isPanelStale = true
    frame ??= requestAnimationFrame(draw)
  }

  function draw(): void {
    frame = undefined
    const { roots, parts } = findParts()
    observe(roots)
    if (!shiftHeld && !isOverPanel) {
      current = closestPart(
        follows === 'pointer' ? pointed : deepActiveElement(),
      )
    }
    if (!current?.isConnected) current = null

    const styleOf = createStyleReader()
    const origin = { left: 0, top: 0 }
    const html = document.documentElement
    outlines.replaceChildren(
      ...measureParts(html, origin, parts, styleOf)
        .filter(isInWindow)
        .map((box) => outline('part', box, box.showLabel && box.label)),
    )

    const trap = options.focusTrap()
    const focused = deepActiveElement()
    const mark = (name: string, target: Element | null, label = '') => {
      if (!target) return []
      const box = clipToAncestors(
        target,
        target.getBoundingClientRect(),
        html,
        styleOf,
      )
      return box ? [outline(name, box, label)] : []
    }
    marks.replaceChildren(
      ...mark('current', current),
      ...mark('mark trap', trap, 'focus trap'),
      ...mark('mark focus', closestPart(focused), 'focus'),
    )
    if (isPanelStale) drawPanel(trap)
    isPanelStale = false

    // A moving part fires no event, and an endless animation no end. Only the
    // outlines follow it: reading the rules of a part each frame is too slow.
    const isMoving = document
      .getAnimations()
      .some(({ playState }) => playState === 'running')
    if (isMoving) frame = requestAnimationFrame(draw)
  }

  function drawPanel(trap: Element | null): void {
    const part = current ? describePart(current) : undefined
    const hint = [
      trap ? 'Focus is held in the marked trap.' : 'No focus trap is active.',
      'Hold Shift to keep this part and move the pointer here.',
      ...(options.shortcut ? [`${options.shortcut} closes X-Ray.`] : []),
    ]
    const content = [
      element('h2', {}, part ? partName(part) : 'No part here'),
      element('small', {}, hint.join(' ')),
      ...(part ? partDetails(part) : []),
      ...diagnosticList(
        part ? 'Other warnings on this page' : 'Warnings on this page',
        options
          .diagnostics()
          .filter((diagnostic) => !part?.diagnostics.includes(diagnostic)),
      ),
    ]
    // New nodes only for new text: a link must not go away under a click.
    const text = content.map((node) => node.outerHTML).join('')
    if (text === panelText) return
    panelText = text
    panel.replaceChildren(...content)
  }

  const resizeObserver = new ResizeObserver(schedule)
  resizeObserver.observe(document.documentElement)
  const mutationObserver = new MutationObserver(schedule)
  const observed = new WeakSet<Node>()

  /**
   * Changes in a shadow root do not reach an observer of the document, and
   * events such as `scroll` do not leave it.
   */
  function observe(roots: readonly Node[]): void {
    for (const root of roots) {
      if (observed.has(root)) continue
      observed.add(root)
      mutationObserver.observe(root, {
        subtree: true,
        childList: true,
        attributes: true,
        characterData: true,
      })
      if (root === document) continue
      for (const type of REDRAW_EVENTS) {
        root.addEventListener(type, schedule, listen)
      }
    }
  }

  const listeners = new AbortController()
  const { signal } = listeners
  const listen = { capture: true, passive: true, signal }
  for (const type of REDRAW_EVENTS)
    window.addEventListener(type, schedule, listen)

  function setShift(held: boolean): void {
    if (held === shiftHeld) return
    shiftHeld = held
    updatePanelPointer()
    schedule()
  }

  function updatePanelPointer(): void {
    // Without Shift, the pointer goes through to the page.
    panel.style.pointerEvents = shiftHeld || isOverPanel ? 'auto' : 'none'
  }

  function onPointer(event: PointerEvent): void {
    const path = event.composedPath()
    isOverPanel = path.includes(panel)
    setShift(event.shiftKey)
    updatePanelPointer()
    if (isOverPanel || shiftHeld) return
    follows = 'pointer'
    pointed = path[0] instanceof Element ? path[0] : null
    if (isNear(event, panel.getBoundingClientRect())) {
      panel.dataset['side'] =
        event.clientX > window.innerWidth / 2 ? 'left' : 'right'
    }
    schedule()
  }

  window.addEventListener('pointermove', onPointer, listen)
  window.addEventListener('pointerdown', onPointer, listen)
  window.addEventListener(
    'keydown',
    ({ key, shiftKey }) => {
      setShift(shiftKey)
      // A modifier alone is no step with the keyboard.
      if (!['Shift', 'Alt', 'Control', 'Meta'].includes(key)) follows = 'focus'
      schedule()
    },
    listen,
  )
  window.addEventListener(
    'keyup',
    (event) => {
      setShift(event.shiftKey)
    },
    listen,
  )
  // The release of a key goes to another window after a switch to it.
  window.addEventListener(
    'blur',
    () => {
      setShift(false)
    },
    { signal },
  )

  // Pressing a link would otherwise take focus from the page.
  panel.addEventListener(
    'mousedown',
    (event) => {
      event.preventDefault()
    },
    {
      signal,
    },
  )
  // The page has no use for a press that is not on it.
  for (const type of [
    'pointerdown',
    'mousedown',
    'pointerup',
    'mouseup',
    'click',
  ]) {
    panel.addEventListener(
      type,
      (event) => {
        event.stopPropagation()
      },
      { signal },
    )
  }

  xrayBridge()?.listeners.add(schedule)
  document.documentElement.append(host)
  // Where the pointer already is; the next move says it exactly.
  pointed = [...document.querySelectorAll(':hover')].at(-1) ?? null
  if (!closestPart(pointed)) follows = 'focus'
  updatePanelPointer()
  draw()

  return () => {
    listeners.abort()
    resizeObserver.disconnect()
    mutationObserver.disconnect()
    xrayBridge()?.listeners.delete(schedule)
    if (frame !== undefined) cancelAnimationFrame(frame)
    host.remove()
  }

  /** The document and its open shadow roots, with the parts in all of them. */
  function findParts(): { roots: Node[]; parts: Element[] } {
    const roots: Node[] = [document]
    const parts: Element[] = []
    const visit = (root: ParentNode) => {
      for (const node of root.querySelectorAll('*')) {
        if (node === host) continue
        if (node.matches(XRAY_PART_SELECTOR)) parts.push(node)
        if (node.shadowRoot) {
          roots.push(node.shadowRoot)
          visit(node.shadowRoot)
        }
      }
    }
    visit(document)
    return { roots, parts }
  }
}

function partName({ scope, part }: GhostXrayPart): string {
  return scope ? `${scope} · ${part}` : part
}

function partDetails({
  states,
  aria,
  tokens,
  unreadableSheets,
  diagnostics,
}: GhostXrayPart): HTMLElement[] {
  return [
    ...diagnosticList('Warnings of this component', diagnostics),
    ...list('State', attributeItems(states)),
    ...list('Accessibility', attributeItems(aria)),
    ...list(
      'Tokens',
      tokens.map(({ name, value, rule }) => {
        const shown = element('code', {}, `${name}: `)
        if (value === undefined) {
          shown.append(element('strong', {}, 'missing'))
        } else {
          if (CSS.supports('color', value)) {
            const swatch = element('span', { class: 'swatch' })
            swatch.style.background = value
            shown.append(swatch)
          }
          shown.append(value)
        }
        return element('li', {}, shown, element('small', {}, rule))
      }),
    ),
    ...(unreadableSheets > 0
      ? [
          element(
            'small',
            {},
            `Stylesheets from another origin that could not be read: ${String(unreadableSheets)}`,
          ),
        ]
      : []),
  ]
}

function attributeItems(
  attributes: Readonly<Record<string, string>>,
): HTMLElement[] {
  return Object.entries(attributes).map(([name, value]) =>
    element(
      'li',
      {},
      element('code', {}, value === '' ? name : `${name}="${value}"`),
    ),
  )
}

function diagnosticList(
  title: string,
  diagnostics: readonly GhostDiagnostic[],
): HTMLElement[] {
  return list(
    title,
    diagnostics.map(({ code, level, message, url }) =>
      element(
        'li',
        {},
        element(
          'a',
          { href: url, target: '_blank', rel: 'noreferrer', tabindex: '-1' },
          code,
        ),
        ` (${level}) ${message}`,
      ),
    ),
  )
}

function list(title: string, items: readonly HTMLElement[]): HTMLElement[] {
  return items.length > 0
    ? [element('h3', {}, title), element('ul', {}, ...items)]
    : []
}

function outline(
  name: string,
  { x, y, width, height }: XrayRect,
  label: string | false,
): HTMLElement {
  const box = element('div', { class: name })
  box.style.translate = `${String(x)}px ${String(y)}px`
  box.style.width = `${String(width)}px`
  box.style.height = `${String(height)}px`
  if (label) box.append(element('span', { class: 'label' }, label))
  return box
}

function element<Tag extends keyof HTMLElementTagNameMap>(
  tag: Tag,
  attributes: Readonly<Record<string, string>> = {},
  ...children: readonly (Node | string)[]
): HTMLElementTagNameMap[Tag] {
  const created = document.createElement(tag)
  for (const [name, value] of Object.entries(attributes)) {
    created.setAttribute(name, value)
  }
  created.append(...children)
  return created
}

function isInWindow({ x, y, width, height }: XrayRect): boolean {
  return (
    x < window.innerWidth &&
    y < window.innerHeight &&
    x + width > 0 &&
    y + height > 0
  )
}

function isNear(
  { clientX, clientY }: PointerEvent,
  { left, top, right, bottom }: DOMRect,
): boolean {
  return (
    clientX > left - PANEL_MARGIN_PX &&
    clientX < right + PANEL_MARGIN_PX &&
    clientY > top - PANEL_MARGIN_PX &&
    clientY < bottom + PANEL_MARGIN_PX
  )
}
