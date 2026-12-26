<script
  setup
  lang="ts"
  generic="TTarget extends GhostTreeSelectTriggerElement = 'button'"
>
import { inject, useTemplateRef } from 'vue'

import type { GhostAsAttributes } from './ghost-host-attributes'
import {
  ghostTreeSelectContextKey,
  type GhostTreeSelectPartExposed,
  type GhostTreeSelectTriggerElement,
} from './ghost-tree-select'
import { useComboboxDialogTrigger } from './use-combobox-dialog-trigger'

defineOptions({ inheritAttrs: false })

// eslint-disable-next-line @typescript-eslint/no-useless-default-assignment -- keeps the default in the manifest
const { as = 'button', disabled = false } = defineProps<
  {
    /** Tag name or component rendered for the closed field. */
    // eslint-disable-next-line @typescript-eslint/no-duplicate-type-constituents -- keeps `h()` working, see docs/standards/typescript.md#polymorphic-as
    as?: TTarget | GhostTreeSelectTriggerElement
    /** Disables the trigger only. */
    disabled?: boolean
  } & /* @vue-ignore */ GhostAsAttributes<TTarget, 'button', 'as' | 'disabled'>
>()
defineSlots<{ default?(): unknown }>()

const context = inject(ghostTreeSelectContextKey)
if (!context) {
  throw new Error('GhostTreeSelectTrigger must be used inside GhostTreeSelect')
}

const host = useTemplateRef('host')
const { element, triggerAttrs, handleClick, handleKeydown } =
  useComboboxDialogTrigger(context, {
    host,
    as: () => as,
    disabled: () => disabled,
  })

defineExpose<GhostTreeSelectPartExposed>({
  get element() {
    return element.value
  },
})
</script>

<template>
  <component
    :is="as"
    ref="host"
    class="ghost-tree-select-trigger"
    v-bind="triggerAttrs()"
    @click="handleClick"
    @keydown="handleKeydown"
  >
    <slot />
  </component>
</template>
