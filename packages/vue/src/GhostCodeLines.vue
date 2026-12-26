<script setup lang="ts">
import { computed, inject, watch } from 'vue'

import { logGhostCode } from './dev-codes'
import {
  ghostCodeBlockContextKey,
  type GhostCodeLine,
  type GhostCodeLinesProps,
  type GhostCodeLinesSlots,
} from './ghost-code-block'
import { visuallyHiddenStyle } from './use-ghost-visually-hidden'

/*
 * Line numbers and highlighted lines for the default slot of GhostCodeBlock
 * (docs/components/code-block-spec.md#code-lines). The text comes from the
 * block, so the lines on screen are the lines Copy writes. The template has
 * no white space between tags, because every space inside `<pre>` shows. The
 * line break is inside its line: a theme that makes each line a box drops text
 * between them, and with it the blank lines of a manual selection.
 */
defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<GhostCodeLinesProps>(), {
  startLine: 1,
  numbers: true,
  highlightedLines: () => [],
})

defineSlots<GhostCodeLinesSlots>()

const block = inject(ghostCodeBlockContextKey, null)

const validStart = computed(
  () => Number.isInteger(props.startLine) && props.startLine >= 0,
)

if (process.env.NODE_ENV !== 'production') {
  if (!block) logGhostCode('GHOST265')
  watch(
    () => props.startLine,
    (value) => {
      if (!validStart.value) logGhostCode('GHOST266', { value: String(value) })
    },
    { immediate: true },
  )
}

const lines = computed((): GhostCodeLine[] => {
  // The same rule as countCodeLines: one line break at the end starts no line.
  const code = block?.code().replace(/\r?\n$/, '')
  if (!code) return []
  const first = validStart.value ? props.startLine : 1
  return code
    .split(/\r?\n/)
    .map((text, index) => ({ number: first + index, index, text }))
})

const marked = computed(() => new Set(props.highlightedLines))

// Inline, so numbers line up and stay out of a selection without a theme too.
// `relative` keeps the hidden texts inside the scrolling, clipped code.
const linesStyle = computed(() => {
  // The largest number, and the space that keeps it off the code.
  const digits = String(lines.value.at(-1)?.number ?? 0).length + 1
  return {
    position: 'relative' as const,
    '--ghost-code-block-number-size': props.numbers
      ? `${String(digits)}ch`
      : undefined,
  }
})
const UNSELECTABLE = { userSelect: 'none', WebkitUserSelect: 'none' } as const
const NUMBER_STYLE = {
  ...UNSELECTABLE,
  display: 'inline-block',
  minInlineSize: 'var(--ghost-code-block-number-size)',
  textAlign: 'end',
} as const
</script>

<!-- prettier-ignore -->
<template>
  <span v-if="block" data-part="lines" :style="linesStyle"
    ><template v-for="line in lines" :key="line.index"
      ><span
        data-part="line"
        :data-highlighted="marked.has(line.number) ? '' : undefined"
        ><span
          v-if="marked.has(line.number)"
          :style="[visuallyHiddenStyle, UNSELECTABLE]"
          >{{ block.messages().highlighted + ' ' }}</span
        ><span v-if="numbers" data-part="line-number" :style="NUMBER_STYLE"
          >{{ `${String(line.number)} ` }}</span
        ><slot name="line" :line="line">{{ line.text }}</slot
        >{{ line.index < lines.length - 1 ? '\n' : '' }}</span
      ></template
    ></span
  >
</template>
