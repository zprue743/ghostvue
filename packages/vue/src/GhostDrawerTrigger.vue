<script
  setup
  lang="ts"
  generic="TTarget extends GhostDrawerTriggerElement = 'button'"
>
import { useTemplateRef } from 'vue'

import { injectDialogPartsContext, useDialogTriggerPart } from './dialog-shared'
import {
  ghostDrawerContextKey,
  type GhostDrawerTriggerElement,
  type GhostDrawerTriggerExposed,
} from './ghost-drawer'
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
    // `| GhostDrawerTriggerElement` keeps `h(Component, props)` and `mount()`
    // working: relating this generic SFC to a non-generic function type can
    // infer a single member of the constraint, which then rejects the props.
    /** Tag name or component rendered for the trigger control. */
    // eslint-disable-next-line @typescript-eslint/no-duplicate-type-constituents -- see above
    as?: TTarget | GhostDrawerTriggerElement
    /** Disables opening or toggling on click or keyboard activation. */
    disabled?: boolean
  } & /* @vue-ignore */ GhostAsAttributes<TTarget, 'button', 'as' | 'disabled'>
>()

const context = injectDialogPartsContext(
  ghostDrawerContextKey,
  'GhostDrawerTrigger',
  'GhostDrawer',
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
  // `aria-haspopup="dialog"` stays: a drawer is an APG dialog.
  { extraAttrs: () => ({ 'data-side': context.side.value }) },
)

defineExpose<GhostDrawerTriggerExposed>(exposed)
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
