<script setup lang="ts">
import { computed } from 'vue'

import GhostInput from './GhostInput.vue'
import QueryBuilderBooleanEditor from './QueryBuilderBooleanEditor.vue'
import QueryBuilderChoiceEditor from './QueryBuilderChoiceEditor.vue'
import QueryBuilderDateEditor from './QueryBuilderDateEditor.vue'
import QueryBuilderNumberEditor from './QueryBuilderNumberEditor.vue'
import { useQueryRuleEditor } from './query-builder-context'

/*
 * Built-in value editor, passed to the `value` slot as `DefaultEditor` and
 * rendered when there is no slot. It takes no props: it reads the rule that
 * renders it through injection, so `<component :is="slot.DefaultEditor" />`
 * works unchanged inside the slot. It picks the editor for the field's type
 * (spec §Composition); the text editor lives here, the others in their own
 * private components.
 */

const { ctx, editor } = useQueryRuleEditor()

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
</script>

<template>
  <GhostInput
    v-if="type === 'text'"
    v-bind="editor.controlProps.value"
    :invalid="editor.controlProps.value['aria-invalid'] === 'true'"
    :model-value="typeof value === 'string' ? value : ''"
    @update:model-value="onText"
  />
  <QueryBuilderChoiceEditor v-else-if="type === 'choice'" />
  <QueryBuilderBooleanEditor v-else-if="type === 'boolean'" />
  <QueryBuilderNumberEditor v-else-if="type === 'number'" />
  <QueryBuilderDateEditor v-else-if="type === 'date'" />
</template>
