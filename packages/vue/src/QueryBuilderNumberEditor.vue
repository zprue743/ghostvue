<script setup lang="ts">
import { computed } from 'vue'

import GhostNumberInput from './GhostNumberInput.vue'
import { useQueryRuleEditor } from './query-builder-context'

/*
 * Number value editor (spec §Composition): one GhostNumberInput, or two
 * labelled "From" and "To" for `between`. The field's `min`, `max` and `step`
 * pass through, so Arrow Up/Down step as GhostNumberInput defines.
 *
 * Clearing an input removes `value` instead of storing `0`, so an empty
 * input reports `value-required` and `0` stays an ordinary value (spec
 * §Missing, empty, zero and false). A range with one end set holds
 * `{ min, max: null }` and reports `value-incomplete`; clearing both ends
 * removes the value.
 *
 * GhostNumberInput commits typed text on blur and on Enter, before a form
 * submits, so it never holds text an Apply could miss and needs no pending
 * state. A value of the wrong shape for the operator (a single number for
 * `between`) is kept and reports `value-invalid` on Apply (spec §Draft); the
 * inputs show it as empty until the user types.
 */

const { ctx, editor } = useQueryRuleEditor()

const range = computed(() => editor.rule.value.operator === 'between')

/** The field's `min`, `max` and `step`, omitting the ones it leaves unset. */
const limits = computed(() => {
  const field = editor.field.value
  const result: { min?: number; max?: number; step?: number } = {}
  if (field?.type !== 'number') return result
  if (field.min !== undefined) result.min = field.min
  if (field.max !== undefined) result.max = field.max
  if (field.step !== undefined) result.step = field.step
  return result
})

const single = computed(() => {
  const value = editor.rule.value.value
  return typeof value === 'number' ? value : null
})

const ends = computed(() => {
  const value = editor.rule.value.value
  if (typeof value === 'object' && 'min' in value && 'max' in value) {
    return { min: value.min, max: value.max }
  }
  return { min: null, max: null }
})

const invalid = computed(
  () => editor.controlProps.value['aria-invalid'] === 'true',
)

function onSingle(value: number | null): void {
  ctx.setValue(editor.rule.value.id, value ?? undefined)
}

function onEnd(end: 'min' | 'max', value: number | null): void {
  const next = { ...ends.value, [end]: value }
  ctx.setValue(
    editor.rule.value.id,
    next.min === null && next.max === null ? undefined : next,
  )
}
</script>

<template>
  <div
    v-if="range"
    role="group"
    :aria-labelledby="editor.controlProps.value['aria-labelledby']"
  >
    <span :id="editor.ids.value.valueStartLabel" data-part="label">{{
      ctx.message('rangeStart')
    }}</span>
    <GhostNumberInput
      :id="editor.controlProps.value.id"
      :aria-labelledby="editor.ids.value.valueStartLabel"
      :aria-describedby="editor.controlProps.value['aria-describedby']"
      :model-value="ends.min"
      v-bind="limits"
      :disabled="editor.controlProps.value.disabled"
      :invalid="invalid"
      @update:model-value="onEnd('min', $event)"
    />
    <span :id="editor.ids.value.valueEndLabel" data-part="label">{{
      ctx.message('rangeEnd')
    }}</span>
    <GhostNumberInput
      :id="editor.ids.value.valueEnd"
      :aria-labelledby="editor.ids.value.valueEndLabel"
      :aria-describedby="editor.controlProps.value['aria-describedby']"
      :model-value="ends.max"
      v-bind="limits"
      :disabled="editor.controlProps.value.disabled"
      :invalid="invalid"
      @update:model-value="onEnd('max', $event)"
    />
  </div>
  <GhostNumberInput
    v-else
    :id="editor.controlProps.value.id"
    :aria-labelledby="editor.controlProps.value['aria-labelledby']"
    :aria-describedby="editor.controlProps.value['aria-describedby']"
    :model-value="single"
    v-bind="limits"
    :disabled="editor.controlProps.value.disabled"
    :invalid="invalid"
    @update:model-value="onSingle"
  />
</template>
