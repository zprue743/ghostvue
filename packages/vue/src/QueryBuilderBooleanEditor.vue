<script setup lang="ts">
import { computed } from 'vue'

import GhostRadioGroup from './GhostRadioGroup.vue'
import GhostRadioGroupItem from './GhostRadioGroupItem.vue'
import { useQueryEditorSeed, useQueryRuleEditor } from './query-builder-context'

/*
 * Yes/no value editor (spec §Composition): a GhostRadioGroup with Yes and No,
 * so arrow keys select (GhostRadioGroup contract). It has no selection until
 * the user picks one, and "No" stores `false`, an ordinary value (spec
 * §Missing, empty, zero and false). The option text comes from
 * `messages.value`, the same formatter that prints a stored yes/no value.
 *
 * The radio group is seeded rather than controlled (see
 * useQueryEditorSeed). The group itself carries the control id: a failed
 * Apply focuses its checked radio, else its first radio. The radios take
 * ids derived from the rule, so focus returns to the same radio when the
 * group remounts (a native form reset, a reseed).
 */

const { ctx, editor } = useQueryRuleEditor()

const selected = useQueryEditorSeed(() => {
  const value = editor.rule.value.value
  return typeof value === 'boolean' ? String(value) : undefined
})

const yes = computed(() => ctx.valueText(true, editor.field.value))
const no = computed(() => ctx.valueText(false, editor.field.value))

function onChange(value: string): void {
  selected.propose(value)
  ctx.setValue(editor.rule.value.id, value === 'true')
}
</script>

<template>
  <GhostRadioGroup
    :id="editor.controlProps.value.id"
    :key="selected.key.value"
    as="div"
    orientation="horizontal"
    :name="`${editor.controlProps.value.id}-input`"
    :default-value="selected.seed.value"
    :disabled="editor.controlProps.value.disabled"
    :invalid="editor.controlProps.value['aria-invalid'] === 'true'"
    :aria-labelledby="editor.controlProps.value['aria-labelledby']"
    :aria-describedby="editor.controlProps.value['aria-describedby']"
    :aria-invalid="editor.controlProps.value['aria-invalid']"
    @update:model-value="onChange"
  >
    <label>
      <GhostRadioGroupItem
        :id="`${editor.controlProps.value.id}-yes`"
        value="true"
      />
      {{ yes }}
    </label>
    <label>
      <GhostRadioGroupItem
        :id="`${editor.controlProps.value.id}-no`"
        value="false"
      />
      {{ no }}
    </label>
  </GhostRadioGroup>
</template>
