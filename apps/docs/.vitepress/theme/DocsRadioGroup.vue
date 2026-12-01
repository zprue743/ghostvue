<script setup lang="ts" generic="T extends string">
import { nextTick } from 'vue'

/** One choice in a {@link DocsRadioGroup}. */
export interface DocsRadioOption<V extends string> {
  value: V
  label: string
}

/*
 * The segmented single-choice control the docs chrome uses for its own
 * settings: the nav theme switcher and the example page toolbar. One
 * implementation keeps their keyboard model and look from drifting apart.
 * Docs chrome only; it is not a library component and is not themed by the
 * component recipes (the classes live in `docs-theme.css`).
 */
const props = defineProps<{
  /** Accessible name of the radio group. */
  label: string
  options: readonly DocsRadioOption<T>[]
  modelValue: T
  /**
   * Prefix for each option's `data-testid` (`<prefix>-<value>`). Omitted when
   * unset so a second group on the page cannot collide with existing ids.
   */
  testIdPrefix?: string
}>()

const emit = defineEmits<{ 'update:modelValue': [value: T] }>()

/*
 * APG radio group: the group is one Tab stop (the checked radio carries
 * tabindex 0, the rest -1), and arrow keys both move focus and check the
 * next option, wrapping at either end. Left/Right follow the inline direction
 * so a right-to-left page keeps ArrowRight pointing at the visually next
 * option; Up/Down always follow DOM order. Home/End jump to the ends.
 */
function onKeydown(event: KeyboardEvent): void {
  const group = event.currentTarget
  if (!(group instanceof HTMLElement)) return
  const rtl = getComputedStyle(group).direction === 'rtl'
  const steps: Partial<Record<string, number>> = {
    ArrowDown: 1,
    ArrowUp: -1,
    ArrowRight: rtl ? -1 : 1,
    ArrowLeft: rtl ? 1 : -1,
  }
  const count = props.options.length
  const current = props.options.findIndex(
    (option) => option.value === props.modelValue,
  )
  let next: number
  if (event.key === 'Home') {
    next = 0
  } else if (event.key === 'End') {
    next = count - 1
  } else {
    const step = steps[event.key]
    if (step === undefined) return
    next = (Math.max(current, 0) + step + count) % count
  }
  event.preventDefault()
  const option = props.options[next]
  if (!option) return
  emit('update:modelValue', option.value)
  // Focus after the tabindex update so the roving stop and focus agree.
  void nextTick(() => {
    group.querySelectorAll<HTMLElement>('[role="radio"]')[next]?.focus()
  })
}
</script>

<template>
  <div
    class="ghost-docs-choice"
    role="radiogroup"
    :aria-label="label"
    @keydown="onKeydown"
  >
    <button
      v-for="option in options"
      :key="option.value"
      type="button"
      class="ghost-docs-choice__option"
      role="radio"
      :aria-checked="modelValue === option.value ? 'true' : 'false'"
      :tabindex="modelValue === option.value ? 0 : -1"
      :data-active="modelValue === option.value ? '' : undefined"
      :data-testid="
        testIdPrefix ? `${testIdPrefix}-${option.value}` : undefined
      "
      @click="emit('update:modelValue', option.value)"
    >
      {{ option.label }}
    </button>
  </div>
</template>
