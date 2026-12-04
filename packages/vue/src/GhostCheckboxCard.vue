<script setup lang="ts">
import { computed, inject, useAttrs, useTemplateRef } from 'vue'

import GhostCheckbox from './GhostCheckbox.vue'
import { splitChoiceCardAttrs } from './choice-card-attrs'
import type { GhostCheckboxExposed } from './ghost-checkbox'
import {
  ghostCheckboxGroupContextKey,
  type GhostCheckboxCardExposed,
} from './ghost-checkbox-group'
import type { GhostHostAttributes } from './ghost-host-attributes'
import { useGhostId } from './use-ghost-id'

/*
 * A card-shaped member of GhostCheckboxGroup. The root is a native <label>
 * around a group-member GhostCheckbox, so a click anywhere on the card toggles
 * the checkbox with no script, and registration, the array model, restore,
 * form reset and the GHOST015-017 warnings all stay with the member. The card
 * only mirrors the group state onto its root for styling.
 */
defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<
    {
      value: string
      disabled?: boolean
    } & /* @vue-ignore */ GhostHostAttributes<
      'label' | 'input',
      'disabled' | 'value'
    >
  >(),
  { disabled: false },
)

const slots = defineSlots<{
  /** The option's accessible name. Phrasing content only. */
  default(): unknown
  /** Supporting detail, announced as the description. Phrasing content only. */
  description?(): unknown
}>()

const injected = inject(ghostCheckboxGroupContextKey, null)
if (!injected) {
  throw new Error('GhostCheckboxCard must be used inside GhostCheckboxGroup')
}
const group = injected

const attrs = useAttrs()
const root = useTemplateRef<HTMLLabelElement>('root')
const checkbox = useTemplateRef<GhostCheckboxExposed>('checkbox')
const labelId = useGhostId('ghost-checkbox-card-label')
const descriptionId = useGhostId('ghost-checkbox-card-description')

// `indeterminate` is dropped so the input and the card root cannot disagree:
// a mixed select-all stays a plain GhostCheckbox.
const DROPPED = new Set(['indeterminate'])

// Same source as the member's own data-state, so the root and the input agree
// after every render, including a controlled refusal that restores the input.
const selected = computed(() => group.isSelected(props.value))
// Only the card's and the group's props. A <fieldset disabled> ancestor is
// matched in the theme with :has(> input:disabled) instead.
const disabled = computed(() => props.disabled || group.disabled.value)

// Slot presence is not reactive, so a computed would keep a stale
// aria-describedby when a conditional description slot is added or removed.
// The split runs during render instead, where slot changes always land.
function splitAttrs() {
  return splitChoiceCardAttrs(
    attrs,
    {
      label: labelId.value,
      description: slots.description ? descriptionId.value : undefined,
    },
    DROPPED,
  )
}

function rootBindings(rootAttrs: Record<string, unknown>) {
  return {
    ...rootAttrs,
    class: ['ghost-checkbox-card', rootAttrs['class']],
    'data-part': 'root',
    'data-state': selected.value ? 'checked' : undefined,
    'data-disabled': disabled.value ? '' : undefined,
  }
}

defineExpose<GhostCheckboxCardExposed>({
  get element() {
    return root.value
  },
  get inputElement() {
    return checkbox.value?.element ?? null
  },
  focus(options?: FocusOptions) {
    checkbox.value?.focus(options)
  },
  blur() {
    checkbox.value?.blur()
  },
})
</script>

<template>
  <label ref="root" v-bind="rootBindings(splitAttrs().root)">
    <GhostCheckbox
      ref="checkbox"
      v-bind="splitAttrs().input"
      :value="props.value"
      :disabled="props.disabled"
    />
    <span :id="labelId" data-part="label"><slot /></span>
    <span v-if="slots.description" :id="descriptionId" data-part="description"
      ><slot name="description"
    /></span>
  </label>
</template>
