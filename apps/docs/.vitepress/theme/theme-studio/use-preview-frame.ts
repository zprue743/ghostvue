import { onBeforeUnmount, onMounted, ref, watch, type Ref } from 'vue'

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

  /** The frame has a new window, with no listeners, each time it loads. */
  function onLoad(): void {
    frame.value?.contentWindow?.addEventListener('hashchange', readView)
    readView()
  }

  function show(next: ThemePreviewView): void {
    view.value = next
    const location = frame.value?.contentWindow?.location
    // The whole address, because the browser would add only a hash to that of
    // this page. `replace`, so that the Back button leaves the Studio.
    location?.replace(new URL(themePreviewHash(next), location.href))
  }

  function onMessage({ data, source }: MessageEvent): void {
    if (source === frame.value?.contentWindow && isThemePreviewReady(data)) {
      send()
    }
  }

  watch(theme, send)
  onMounted(() => {
    window.addEventListener('message', onMessage)
  })
  onBeforeUnmount(() => {
    window.removeEventListener('message', onMessage)
  })

  return { view, onLoad, show }
}
