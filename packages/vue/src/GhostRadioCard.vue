<script setup lang="ts">
import { computed, inject, useAttrs, useTemplateRef } from 'vue'

import GhostRadioGroupItem from './GhostRadioGroupItem.vue'
import { splitChoiceCardAttrs } from './choice-card-attrs'
import type { GhostHostAttributes } from './ghost-host-attributes'
import {
  ghostRadioGroupContextKey,
  type GhostRadioCardExposed,
  type GhostRadioGroupItemExposed,
} from './ghost-radio-group'
import { useGhostId } from './use-ghost-id'

/*
 * A card-shaped member of GhostRadioGroup. The root is a native <label> around
 * the existing GhostRadioGroupItem, so a click anywhere on the card activates
 * the radio with no script, and registration, keyboard, restore and form reset
 * all stay with the item. The card only mirrors the group state onto its root
 * for styling.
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

const injected = inject(ghostRadioGroupContextKey, null)
if (!injected) {
  throw new Error('GhostRadioCard must be used inside GhostRadioGroup')
}
const context = injected

const attrs = useAttrs()
const root = useTemplateRef<HTMLLabelElement>('root')
const item = useTemplateRef<GhostRadioGroupItemExposed>('item')
const labelId = useGhostId('ghost-radio-card-label')
const descriptionId = useGhostId('ghost-radio-card-description')

// Same source as the item's own data-state, so the root and the input agree
// after every render, including a controlled refusal that restores the input.
const selected = computed(() => context.isSelected(props.value))
// Only the card's and the group's props. A <fieldset disabled> ancestor is
// matched in the theme with :has(> input:disabled) instead.
const disabled = computed(() => props.disabled || context.disabled.value)

// Slot presence is not reactive, so a computed would keep a stale
// aria-describedby when a conditional description slot is added or removed.
// The split runs during render instead, where slot changes always land.
function splitAttrs() {
  return splitChoiceCardAttrs(attrs, {
    label: labelId.value,
    description: slots.description ? descriptionId.value : undefined,
  })
}

function rootBindings(rootAttrs: Record<string, unknown>) {
  return {
    ...rootAttrs,
    class: ['ghost-radio-card', rootAttrs['class']],
    'data-part': 'root',
    'data-state': selected.value ? 'checked' : undefined,
    'data-disabled': disabled.value ? '' : undefined,
  }
}

defineExpose<GhostRadioCardExposed>({
  get element() {
    return root.value
  },
  get inputElement() {
    return item.value?.element ?? null
  },
  focus(options?: FocusOptions) {
    item.value?.focus(options)
  },
  blur() {
    item.value?.blur()
  },
})
</script>

<template>
  <label ref="root" v-bind="rootBindings(splitAttrs().root)">
    <GhostRadioGroupItem
      ref="item"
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
