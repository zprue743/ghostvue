<script setup lang="ts">
import { computed, inject } from 'vue'

import GhostInput from './GhostInput.vue'
import {
  queryBuilderContextKey,
  queryBuilderRuleEditorKey,
} from './query-builder-context'

/*
 * Built-in value editor, passed to the `value` slot as `DefaultEditor` and
 * rendered when there is no slot. It takes no props: it reads the rule that
 * renders it through injection, so `<component :is="slot.DefaultEditor" />`
 * works unchanged inside the slot.
 *
 * This slice ships the text editor (spec §Implementation gate, step 2). The
 * choice, yes/no, date and number editors follow; until then those fields
 * show their stored value as text, and an app supplies editors through the
 * `value` slot.
 */

const builder = inject(queryBuilderContextKey)
const rule = inject(queryBuilderRuleEditorKey)
if (!builder || !rule) {
  throw new Error(
    'The query builder DefaultEditor must be rendered by GhostQueryBuilder',
  )
}
const ctx = builder
const editor = rule

const value = computed(() => editor.rule.value.value)
const type = computed(() => editor.field.value?.type)

/*
 * An empty input removes `value` rather than storing `""`, so a text rule
 * with nothing typed reports `value-required` and points to "is empty text"
 * (spec §Missing, empty, zero and false). A restored value that is not a
 * string shows an empty input and its `value-invalid` issue until the first
 * keystroke replaces it.
 */
function onText(next: string): void {
  ctx.setValue(editor.rule.value.id, next === '' ? undefined : next)
}

const storedText = computed(() =>
  value.value === undefined
    ? ''
    : ctx.valueText(value.value, editor.field.value),
)
</script>

<template>
  <GhostInput
    v-if="type === 'text'"
    v-bind="editor.controlProps.value"
    :invalid="editor.controlProps.value['aria-invalid'] === 'true'"
    :model-value="typeof value === 'string' ? value : ''"
    @update:model-value="onText"
  />
  <span v-else :id="editor.controlProps.value.id" data-part="value-text">{{
    storedText
  }}</span>
</template>
