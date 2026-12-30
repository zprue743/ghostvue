import { onBeforeUnmount, onMounted, ref, watch, type Ref } from 'vue'

import { showPartInPreview, type PreviewPart } from './preview-part'
import {
  isThemePreviewReady,
  sendThemeToPreview,
  themePreviewHash,
  themePreviewViews,
  type ThemePreviewTheme,
  type ThemePreviewView,
} from './preview-theme'

/**
 * Connects the frame with the preview app to the page: sends the theme, and
 * keeps `view` in step with the links inside the app.
 */
export function usePreviewFrame(
  frame: Readonly<Ref<HTMLIFrameElement | null>>,
  theme: () => ThemePreviewTheme | undefined,
) {
  const view = ref<ThemePreviewView>('overview')

  function send(): void {
    const current = theme()
    if (frame.value && current) sendThemeToPreview(frame.value, current)
  }

  function readView(): void {
    const hash = frame.value?.contentWindow?.location.hash
    const current = themePreviewViews.find(
      ({ id }) => themePreviewHash(id) === hash,
    )
    if (current) view.value = current.id
  }

  /** The app listens. What it had to point out before that waits for it. */
  let listening = false
  let waiting: PreviewPart | undefined

  /** Points out a part of the Components view. */
  function showPart(part: PreviewPart): void {
    show('components')
    if (listening && frame.value) showPartInPreview(frame.value, part)
    else waiting = part
  }

  let loaded = false

  /**
   * The frame has a new window, with no listeners, each time it loads. The view
   * can have been chosen before that.
   */
  function onLoad(): void {
    loaded = true
    frame.value?.contentWindow?.addEventListener('hashchange', readView)
    show(view.value)
  }

  function show(next: ThemePreviewView): void {
    view.value = next
    const location = frame.value?.contentWindow?.location
    if (!loaded || !location) return
    // The whole address, because the browser would add only a hash to that of
    // this page. `replace`, so that the Back button leaves the Studio.
    location.replace(new URL(themePreviewHash(next), location.href))
  }

  function onMessage({ data, source }: MessageEvent): void {
    if (source === frame.value?.contentWindow && isThemePreviewReady(data)) {
      send()
      listening = true
      if (waiting) showPart(waiting)
      waiting = undefined
    }
  }

  watch(theme, send)
  onMounted(() => {
    window.addEventListener('message', onMessage)
  })
  onBeforeUnmount(() => {
    window.removeEventListener('message', onMessage)
  })

  return { view, onLoad, show, showPart }
}
