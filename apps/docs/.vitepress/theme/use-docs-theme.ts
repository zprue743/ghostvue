import { onMounted, onUnmounted, readonly, ref, type Ref } from 'vue'

import { switchDocsTheme } from './docs-theme-transition'
import {
  DOCS_DEFAULT_THEME,
  isDocsThemeName,
  type DocsThemeName,
} from './restore-theme'

function readDocsTheme(): DocsThemeName {
  const value = document.documentElement.getAttribute('data-ghost-theme')
  return value && isDocsThemeName(value) ? value : DOCS_DEFAULT_THEME
}

/**
 * The docs flagship theme as reactive state for a control.
 *
 * `data-ghost-theme` on `<html>` is the single source of truth (written by the
 * first-paint script and by {@link switchDocsTheme}); every control observes
 * it rather than holding its own store, so the nav switcher and the example
 * toolbar always show the same flagship whichever one the reader used.
 *
 * The server render reports the default theme; the real value is read on
 * mount, so SSR markup never depends on browser storage.
 */
export function useDocsTheme(): {
  theme: Readonly<Ref<DocsThemeName>>
  setTheme: (next: DocsThemeName) => void
} {
  const theme = ref<DocsThemeName>(DOCS_DEFAULT_THEME)
  let observer: MutationObserver | undefined

  onMounted(() => {
    theme.value = readDocsTheme()
    observer = new MutationObserver(() => {
      theme.value = readDocsTheme()
    })
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-ghost-theme'],
    })
  })

  onUnmounted(() => {
    observer?.disconnect()
  })

  function setTheme(next: DocsThemeName): void {
    // Checked state follows the choice at once. The attribute itself is
    // written a frame later, inside the crossfade.
    theme.value = next
    switchDocsTheme(next)
  }

  return { theme: readonly(theme), setTheme }
}
