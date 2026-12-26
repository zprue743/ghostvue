import { codeToTokens, type BundledLanguage, type ThemedToken } from 'shiki'
import {
  computed,
  onMounted,
  shallowRef,
  toValue,
  watch,
  type MaybeRefOrGetter,
} from 'vue'

/**
 * Shiki tokens for each line of `code`. `undefined` while Shiki loads and while
 * the tokens belong to an earlier text, so render the plain line then. The
 * server sends plain lines, and the colors come after the page is mounted.
 */
export function useShikiLines(
  code: MaybeRefOrGetter<string>,
  lang: MaybeRefOrGetter<BundledLanguage>,
) {
  const result = shallowRef<{ key: string; lines: ThemedToken[][] }>()
  const key = computed(() => `${toValue(lang)}\n${toValue(code)}`)

  async function highlight() {
    const current = key.value
    const { tokens: lines } = await codeToTokens(toValue(code), {
      lang: toValue(lang),
      themes: {
        light: 'github-light-high-contrast',
        dark: 'github-dark-high-contrast',
      },
      defaultColor: false,
    })
    // Shiki counts the end of a final line break as one more, empty line.
    if (lines.at(-1)?.length === 0) lines.pop()
    // An earlier text can take longer than the one after it.
    if (current === key.value) result.value = { key: current, lines }
  }
  onMounted(() => watch(key, highlight, { immediate: true }))

  return computed(() =>
    result.value?.key === key.value ? result.value.lines : undefined,
  )
}
