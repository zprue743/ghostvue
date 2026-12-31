<script setup lang="ts">
import { computed } from 'vue'

import GhostSelect from './GhostSelect.vue'
import GhostSelectContent from './GhostSelectContent.vue'
import GhostSelectOption from './GhostSelectOption.vue'
import GhostSelectTrigger from './GhostSelectTrigger.vue'
import GhostSelectValue from './GhostSelectValue.vue'
import { useQueryEditorSeed, useQueryRuleEditor } from './query-builder-context'
import { BUILT_IN_POPUP_OFFSET } from './popup-position'
import { isQueryPeriod } from '@ghostvue/core/query'

/*
 * Value editor of the date operator `during` (spec §Relative dates): a
 * GhostSelect of the field's periods. A saved period that the field no longer
 * offers is valid, so it stays an ordinary option while it is selected.
 *
 * The option texts come from `messages.value`, so the select, the names of
 * Remove buttons and read-only text always agree. The trigger carries the
 * `ghost-select-trigger` recipe class for the reason given in
 * QueryBuilderChoiceEditor.vue.
 */

const { ctx, editor } = useQueryRuleEditor()

const selected = computed(() => {
  const value = editor.rule.value.value
  return isQueryPeriod(value) ? value : undefined
})

/** Seeded rather than controlled (see useQueryEditorSeed). */
const seed = useQueryEditorSeed(() => selected.value)

const periods = computed<readonly string[]>(() => {
  const id = editor.rule.value.field
  const offered =
    id === null ? [] : (ctx.schema.value.byId.get(id)?.periods ?? [])
  return selected.value === undefined || offered.includes(selected.value)
    ? offered
    : [selected.value, ...offered]
})

function onSelect(value: string | undefined): void {
  if (!isQueryPeriod(value)) return
  seed.propose(value)
  ctx.setValue(editor.rule.value.id, value)
}
</script>

<template>
  <GhostSelect
    :key="seed.key.value"
    :default-value="seed.seed.value"
    :disabled="editor.controlProps.value.disabled"
    :invalid="editor.controlProps.value['aria-invalid'] === 'true'"
    @update:model-value="onSelect"
  >
    <GhostSelectTrigger
      :id="editor.controlProps.value.id"
      class="ghost-select-trigger"
      :aria-labelledby="editor.controlProps.value['aria-labelledby']"
      :aria-describedby="editor.controlProps.value['aria-describedby']"
    >
      <GhostSelectValue />
    </GhostSelectTrigger>
    <GhostSelectContent
      placement="bottom-start"
      :offset="BUILT_IN_POPUP_OFFSET"
      class="ghost-query-builder-listbox"
    >
      <GhostSelectOption
        v-for="period in periods"
        :key="period"
        :value="period"
      >
        {{ ctx.valueText(period, editor.field.value) }}
      </GhostSelectOption>
    </GhostSelectContent>
  </GhostSelect>
</template>
