<script setup lang="ts">
import { onBeforeUpdate, provide, useAttrs } from 'vue'

import { logGhostCode } from './dev-codes'
import { ghostTabsContextKey, type GhostTabsExposed } from './ghost-tabs'
import { applyTabsSelectionTabStops } from './sync-tabs-selection-tab-stops'
import { useGhostTabs } from './use-ghost-tabs'

// GhostTabs renders only its slot, so Vue has no element to put fallthrough
// attributes on. Turning inheritAttrs off replaces Vue's generic fragment
// warning with GHOST122, which says where the attributes belong instead.
defineOptions({ inheritAttrs: false })

// Explicit `modelValue: undefined` prevents Vue from coercing an omitted string prop,
// preserving uncontrolled mode in useControllableState.
const props = withDefaults(
  defineProps<{
    /** Controlled selected tab value. Omit for uncontrolled mode. */
    modelValue?: string | undefined
    /** Initial selected value when `modelValue` is omitted. */
    defaultValue?: string | undefined
    /** Focus-driven (`automatic`) vs explicit activation (`manual`) tab selection. */
    activationMode?: 'automatic' | 'manual'
    /** Tab list orientation for arrow-key roving and `aria-orientation`. */
    orientation?: 'horizontal' | 'vertical'
    /** Explicit text direction for roving focus within the tab list. */
    dir?: 'ltr' | 'rtl' | undefined
  }>(),
  {
    modelValue: undefined,
    defaultValue: undefined,
    activationMode: 'automatic',
    orientation: 'horizontal',
    dir: undefined,
  },
)

const emit = defineEmits<{
  /** Emitted when the selected tab value changes. */
  'update:modelValue': [value: string]
}>()

defineSlots<{
  default(props: { modelValue: string | undefined }): unknown
}>()

if (process.env.NODE_ENV !== 'production') {
  const attrs = useAttrs()
  // Once per instance, so re-renders do not repeat it. A change to attrs
  // re-renders this component, so attributes added after mount are caught in
  // onBeforeUpdate; the setup check also covers server rendering.
  let warned = false
  const warnOnAttrs = () => {
    const names = Object.keys(attrs)
    if (warned || names.length === 0) return
    warned = true
    logGhostCode('GHOST122', { attributes: names.join(', ') })
  }
  warnOnAttrs()
  onBeforeUpdate(warnOnAttrs)
}

const tabs = useGhostTabs({
  modelValue: () => props.modelValue,
  defaultValue: () => props.defaultValue,
  activationMode: () => props.activationMode,
  orientation: () => props.orientation,
  dir: () => props.dir,
  onValueChange: (next) => {
    emit('update:modelValue', next)
  },
})

defineExpose<GhostTabsExposed>({
  get element() {
    return null
  },
})

provide(ghostTabsContextKey, {
  modelValue: tabs.modelValue,
  activationMode: tabs.activationMode,
  orientation: tabs.orientation,
  dir: tabs.dir,
  tabStopValue: tabs.tabStopValue,
  select: tabs.select,
  isSelected: tabs.isSelected,
  registerTrigger: tabs.registerTrigger,
  setTriggerDisabled: tabs.setTriggerDisabled,
  unregisterTrigger: tabs.unregisterTrigger,
  registerPanel: tabs.registerPanel,
  unregisterPanel: tabs.unregisterPanel,
  getTriggerId: tabs.getTriggerId,
  getPanelId: tabs.getPanelId,
  registryVersion: tabs.registryVersion,
  syncSelectionTabStops(listRoot) {
    applyTabsSelectionTabStops(listRoot, tabs.tabStopValue.value)
  },
})
</script>

<template>
  <slot :model-value="tabs.modelValue.value" />
</template>
