<script
  setup
  lang="ts"
  generic="TTarget extends GhostCommandPaletteTriggerElement = 'button'"
>
import { computed, useAttrs, useTemplateRef } from 'vue'

import { injectCommandPaletteContext } from './command-palette-context'
import { useDialogTriggerPart } from './dialog-shared'
import type {
  GhostCommandPaletteTriggerElement,
  GhostCommandPaletteTriggerExposed,
} from './ghost-command-palette'
import type { GhostAsAttributes } from './ghost-host-attributes'

defineOptions({
  inheritAttrs: false,
})

// eslint-disable-next-line @typescript-eslint/no-useless-default-assignment -- keeps the default in the manifest
const { as = 'button', disabled = false } = defineProps<
  {
    /** Tag name or component rendered for the trigger control. */
    // eslint-disable-next-line @typescript-eslint/no-duplicate-type-constituents -- keeps `h()` working, see docs/standards/typescript.md#polymorphic-as
    as?: TTarget | GhostCommandPaletteTriggerElement
    /** Disables opening from this trigger; the root `disabled` also applies. */
    disabled?: boolean
  } & /* @vue-ignore */ GhostAsAttributes<TTarget, 'button', 'as' | 'disabled'>
>()

const context = injectCommandPaletteContext('GhostCommandPaletteTrigger')
const attrs = useAttrs()
const hostRef = useTemplateRef('host')

// The dialog trigger mechanics read `disabled`; a disabled palette
// disables every trigger without the consumer repeating the prop.
const partProps = {
  get as() {
    return as
  },
  get disabled() {
    return disabled || context.disabled.value
  },
}

// The trigger is part of the widget for non-modal focus departure (C4), so
// focus leaving it while the palette is open is reported like the content's.
const {
  triggerAttrs,
  onClick: handleClick,
  onKeydown: handleKeydown,
  exposed,
} = useDialogTriggerPart(context.dialog, partProps, hostRef)

const attrsWithClass = computed(() => ({
  ...triggerAttrs.value,
  class: ['ghost-command-palette-trigger', attrs.class],
}))

defineExpose<GhostCommandPaletteTriggerExposed>(exposed)
</script>

<template>
  <component
    :is="as"
    ref="host"
    v-bind="attrsWithClass"
    @click="handleClick"
    @keydown="handleKeydown"
    @focusout="context.notifyFocusOut"
  >
    <slot />
  </component>
</template>
