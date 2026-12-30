import { computed, onBeforeUnmount, ref, watch } from 'vue'

import { reportContrast } from './contrast-report'
import type { ThemeStudio } from './use-theme-studio'

/** An edit has settled when no other one has followed for this long. */
const SETTLED_MS = 1_000

/**
 * The contrast report of the theme in the preview, and what to say about it to
 * people who do not see its count change.
 */
export function useContrastReport({ state, shown }: ThemeStudio) {
  const report = computed(() =>
    shown.value
      ? reportContrast(
          shown.value.contrast,
          shown.value.settings,
          shown.value.colors,
        )
      : undefined,
  )
  const count = computed(() => report.value?.problems.length)

  /** For a live region. A drag says nothing until its last value has settled. */
  const message = ref('')
  let said: number | undefined
  let settling: ReturnType<typeof setTimeout> | undefined
  watch([state, shown], () => {
    clearTimeout(settling)
    if (count.value === undefined) return
    // How the saved work was left is no news.
    said ??= count.value
    settling = setTimeout(() => {
      if (count.value === undefined || count.value === said) return
      said = count.value
      message.value = `Contrast: ${problemCount(count.value)}.`
    }, SETTLED_MS)
  })
  onBeforeUnmount(() => {
    clearTimeout(settling)
  })

  return { report, count, message }
}

export function problemCount(count: number): string {
  if (count === 0) return 'no problems'
  return count === 1 ? '1 problem' : `${String(count)} problems`
}
