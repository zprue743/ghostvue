<script
  setup
  lang="ts"
  generic="TTarget extends GhostDialogTriggerElement = 'button'"
>
import { useTemplateRef } from 'vue'

import { injectDialogPartsContext, useDialogTriggerPart } from './dialog-shared'
import {
  ghostDialogContextKey,
  type GhostDialogTriggerElement,
  type GhostDialogTriggerExposed,
} from './ghost-dialog'
import type { GhostAsAttributes } from './ghost-host-attributes'

defineOptions({
  inheritAttrs: false,
})

// Destructure defaults rather than `withDefaults`, which cannot resolve the
// declared keys next to the type-parameterized `@vue-ignore` attributes. See
// docs/standards/typescript.md#polymorphic-as.
const {
  as = 'button',
  // Vue already casts an absent Boolean prop to `false`; the default keeps it
  // in the manifest and docs API table.
  // eslint-disable-next-line @typescript-eslint/no-useless-default-assignment
  disabled = false,
} = defineProps<
  {
    // `| GhostDialogTriggerElement` keeps `h(Component, props)` and `mount()`
    // working: relating this generic SFC to a non-generic function type can
    // infer a single member of the constraint, which then rejects the props.
    /** Tag name or component rendered for the trigger control. */
    // eslint-disable-next-line @typescript-eslint/no-duplicate-type-constituents -- see above
    as?: TTarget | GhostDialogTriggerElement
    /** Disables opening or toggling on click or keyboard activation. */
    disabled?: boolean
  } & /* @vue-ignore */ GhostAsAttributes<TTarget, 'button', 'as' | 'disabled'>
>()

const context = injectDialogPartsContext(
  ghostDialogContextKey,
  'GhostDialogTrigger',
  'GhostDialog',
)
const hostRef = useTemplateRef('host')

const { triggerAttrs, onClick, onKeydown, exposed } = useDialogTriggerPart(
  context,
  {
    get as() {
      return as
    },
    get disabled() {
      return disabled
    },
  },
  hostRef,
)

defineExpose<GhostDialogTriggerExposed>(exposed)
</script>

<template>
  <component
    :is="as"
    ref="host"
    v-bind="triggerAttrs"
    @click="onClick"
    @keydown="onKeydown"
  >
    <slot />
  </component>
</template>
