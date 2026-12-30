/** A part of the Components view that the page around the frame points out. */
export interface PreviewPart {
  /** The heading of its card. */
  specimen: string
  /** What is written on it. Without this, the whole card is meant. */
  text?: string
  /** The look to keep it in: a value of the button's `data-visual-state`. */
  state?: 'hover' | 'selected' | 'active'
}

const SHOW = 'ghostvue-theme-preview:show'

/** For the page: points out a part, once the app inside `frame` has it. */
export function showPartInPreview(
  frame: HTMLIFrameElement,
  part: PreviewPart,
): void {
  frame.contentWindow?.postMessage({ type: SHOW, part }, window.location.origin)
}

/** The view can still be loading its code when it has to show a part. */
const PATIENCE_MS = 10_000

/**
 * For the app: scrolls to each part it is asked for, marks it and keeps it in
 * its state, until the next one or a press anywhere.
 *
 * @param ready - Whether the Components view is the current one.
 * @returns Stops listening.
 */
export function receivePreviewPart(ready: () => boolean): () => void {
  let marked: HTMLElement | undefined
  let search = 0

  function clear(): void {
    cancelAnimationFrame(search)
    marked?.removeAttribute('data-shown-part')
    marked?.removeAttribute('data-visual-state')
    marked = undefined
  }

  function show(part: PreviewPart, until: number): void {
    const element = ready() ? findPart(part) : undefined
    if (!element) {
      if (performance.now() < until) {
        search = requestAnimationFrame(() => {
          show(part, until)
        })
      }
      return
    }
    marked = element
    element.setAttribute('data-shown-part', '')
    if (part.state) element.setAttribute('data-visual-state', part.state)
    // Not `scrollIntoView`, which would scroll the page around the frame too.
    const { top, height } = element.getBoundingClientRect()
    window.scrollBy(
      0,
      top + Math.min(height, window.innerHeight) / 2 - window.innerHeight / 2,
    )
  }

  function onMessage({ data, origin, source }: MessageEvent): void {
    if (origin !== window.location.origin || source !== window.parent) return
    if (!isShowMessage(data)) return
    clear()
    show(data.part, performance.now() + PATIENCE_MS)
  }

  window.addEventListener('message', onMessage)
  document.addEventListener('pointerdown', clear)
  return () => {
    window.removeEventListener('message', onMessage)
    document.removeEventListener('pointerdown', clear)
    clear()
  }
}

function findPart({ specimen, text }: PreviewPart): HTMLElement | undefined {
  const card = [
    ...document.querySelectorAll<HTMLElement>('[data-specimen]'),
  ].find((element) => element.dataset['specimen'] === specimen)
  if (!card || text === undefined) return card
  return [...card.querySelectorAll('button')].find(
    (button) => button.textContent.trim() === text,
  )
}

function isShowMessage(data: unknown): data is { part: PreviewPart } {
  return (
    typeof data === 'object' &&
    data !== null &&
    'type' in data &&
    data.type === SHOW &&
    'part' in data &&
    typeof data.part === 'object' &&
    data.part !== null
  )
}
