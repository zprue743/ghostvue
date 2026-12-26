<script setup lang="ts">
import { computed, provide } from 'vue'

import GhostInput from './GhostInput.vue'
import type { GhostQueryValueControlProps } from './ghost-query-builder'
import QueryBuilderBooleanEditor from './QueryBuilderBooleanEditor.vue'
import QueryBuilderChoiceEditor from './QueryBuilderChoiceEditor.vue'
import QueryBuilderDateEditor from './QueryBuilderDateEditor.vue'
import QueryBuilderNumberEditor from './QueryBuilderNumberEditor.vue'
import QueryBuilderPeriodEditor from './QueryBuilderPeriodEditor.vue'
import {
  queryBuilderRuleEditorKey,
  queryEditorShowsValue,
  useQueryRuleEditor,
} from './query-builder-context'

/*
 * Built-in value editor, passed to the `value` slot as `DefaultEditor` and
 * rendered when there is no slot. It takes no props: it reads the rule that
 * renders it through injection, so `<component :is="slot.DefaultEditor" />`
 * works unchanged inside the slot. It picks the editor for the field's type
 * (spec §Composition); the text editor lives here, the others in their own
 * private components.
 *
 * A retained value that the editor cannot show in its control (a restored
 * unparseable date, a string on a number field, a value kept across an
 * operator change) is printed next to it as `value-text` and added to the
 * control's description, so the user sees what the `value-invalid` issue
 * is about until their first edit replaces it.
 */

const { ctx, editor } = useQueryRuleEditor()

const value = computed(() => editor.rule.value.value)
const type = computed(() => editor.field.value?.type)

const storedText = computed(() => {
  const current = value.value
  const fieldType = type.value
  if (current === undefined || fieldType === undefined) return null
  return queryEditorShowsValue(current, fieldType, editor.rule.value.operator)
    ? null
    : ctx.valueText(current, editor.field.value)
})

const controlProps = computed<GhostQueryValueControlProps>(() => {
  const base = editor.controlProps.value
  if (storedText.value === null) return base
  const describedBy = [base['aria-describedby'], editor.ids.value.valueStored]
    .filter((id) => id !== undefined)
    .join(' ')
  return { ...base, 'aria-describedby': describedBy }
})

provide(queryBuilderRuleEditorKey, { ...editor, controlProps })

/*
 * An empty input removes `value` rather than storing `""`, so a text rule
 * with nothing typed reports `value-required` and points to "is empty text"
 * (spec §Missing, empty, zero and false).
 */
function onText(next: string): void {
  ctx.setValue(editor.rule.value.id, next === '' ? undefined : next)
}
</script>

<template>
  <GhostInput
    v-if="type === 'text'"
    v-bind="controlProps"
    :invalid="controlProps['aria-invalid'] === 'true'"
    :model-value="typeof value === 'string' ? value : ''"
    @update:model-value="onText"
  />
  <QueryBuilderChoiceEditor v-else-if="type === 'choice'" />
  <QueryBuilderBooleanEditor v-else-if="type === 'boolean'" />
  <QueryBuilderNumberEditor v-else-if="type === 'number'" />
  <QueryBuilderPeriodEditor
    v-else-if="type === 'date' && editor.rule.value.operator === 'during'"
  />
  <QueryBuilderDateEditor v-else-if="type === 'date'" />
  <span
    v-if="storedText !== null"
    :id="editor.ids.value.valueStored"
    data-part="value-text"
    >{{ storedText }}</span
  >
</template>
