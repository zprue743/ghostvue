<script setup lang="ts">
import { computed } from 'vue'

import GhostSelect from './GhostSelect.vue'
import GhostSelectContent from './GhostSelectContent.vue'
import GhostSelectOption from './GhostSelectOption.vue'
import GhostSelectTrigger from './GhostSelectTrigger.vue'
import GhostSelectValue from './GhostSelectValue.vue'
import { useQueryEditorSeed, useQueryRuleEditor } from './query-builder-context'
import { BUILT_IN_POPUP_OFFSET } from './popup-position'
import { isQueryListOperator } from '@ghostvue/core/query'

/*
 * Choice value editor (spec §Composition): a GhostSelect for `is` and
 * `isNot`, and a GhostSelect with `multiple` for the operators that take a
 * list of options (`isAnyOf`, `isNoneOf` and the three `includes` operators).
 * `multiple` is read once at setup, so the select is keyed by mode and an
 * operator change between the two remounts only the select.
 *
 * Only active options are offered (spec §Field schema: a retired option is
 * kept for saved filters but not offered for new values). A stored value
 * that is not an active option (retired, or unknown to the schema) still
 * renders as an option while it is selected, so the trigger shows its label
 * next to the `option-retired` or `value-invalid` issue. In single mode it is
 * disabled, so it cannot be picked again; in multiple mode it stays enabled
 * so the user can deselect it, and it disappears once deselected. With
 * `partialOptions`, a value that is not in the schema is valid, so it is an
 * ordinary option while it is selected.
 *
 * A value of the wrong shape for the operator (an array for `is`, after an
 * operator change) is kept in the draft and reports `value-invalid` on
 * Apply (spec §Draft); the select shows no selection until the user picks.
 *
 * Both triggers carry the standalone `ghost-select-trigger` recipe class, as
 * the Field and Operator triggers do (see QueryBuilderRule.vue).
 */

const { ctx, editor } = useQueryRuleEditor()

const many = computed(() => isQueryListOperator(editor.rule.value.operator))

const options = computed(() => {
  const field = editor.field.value
  return field?.type === 'choice' ? field.options : []
})

const partial = computed(() => {
  const field = editor.field.value
  return field?.type === 'choice' && field.partialOptions === true
})

const singleValue = computed(() => {
  const value = editor.rule.value.value
  return typeof value === 'string' ? value : undefined
})

/** The single select is seeded rather than controlled (see useQueryEditorSeed). */
const single = useQueryEditorSeed(() => singleValue.value)

const list = computed<string[]>(() => {
  const value = editor.rule.value.value
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string')
    : []
})

const active = computed(() => options.value.filter((option) => !option.retired))

/** Selected values that are not active options, with their best label. */
const unavailable = computed(() => {
  const selected = many.value
    ? list.value
    : singleValue.value === undefined
      ? []
      : [singleValue.value]
  return [...new Set(selected)]
    .filter((value) => !active.value.some((option) => option.value === value))
    .map((value) => {
      const option = options.value.find((entry) => entry.value === value)
      return {
        value,
        label: option?.label ?? value,
        disabled: !partial.value || option !== undefined,
      }
    })
})

const invalid = computed(
  () => editor.controlProps.value['aria-invalid'] === 'true',
)

function onSingle(value: string | undefined): void {
  if (value === undefined) return
  single.propose(value)
  ctx.setValue(editor.rule.value.id, value)
}

/** An empty list stays `[]`, which reports `value-required` (spec §Draft). */
function onMany(value: string[]): void {
  ctx.setValue(editor.rule.value.id, value)
}
</script>

<template>
  <GhostSelect
    v-if="many"
    key="many"
    multiple
    :model-value="list"
    :disabled="editor.controlProps.value.disabled"
    :invalid="invalid"
    @update:model-value="onMany"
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
        v-for="option in unavailable"
        :key="`stored:${option.value}`"
        :value="option.value"
      >
        {{ option.label }}
      </GhostSelectOption>
      <GhostSelectOption
        v-for="option in active"
        :key="option.value"
        :value="option.value"
      >
        {{ option.label }}
      </GhostSelectOption>
    </GhostSelectContent>
  </GhostSelect>
  <GhostSelect
    v-else
    :key="`single:${String(single.key.value)}`"
    :default-value="single.seed.value"
    :disabled="editor.controlProps.value.disabled"
    :invalid="invalid"
    @update:model-value="onSingle"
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
        v-for="option in unavailable"
        :key="`stored:${option.value}`"
        :value="option.value"
        :disabled="option.disabled"
      >
        {{ option.label }}
      </GhostSelectOption>
      <GhostSelectOption
        v-for="option in active"
        :key="option.value"
        :value="option.value"
      >
        {{ option.label }}
      </GhostSelectOption>
    </GhostSelectContent>
  </GhostSelect>
</template>
