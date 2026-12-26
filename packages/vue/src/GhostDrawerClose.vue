<script
  setup
  lang="ts"
  generic="TTarget extends GhostDrawerCloseElement = 'button'"
>
import { useTemplateRef } from 'vue'

import { watchEarlyCancellation } from './click-cancellation'
import { injectDialogPartsContext, useDialogClosePart } from './dialog-shared'
import {
  ghostDrawerContextKey,
  type GhostDrawerCloseElement,
  type GhostDrawerCloseExposed,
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
    // `| GhostDrawerCloseElement` keeps `h(Component, props)` and `mount()`
    // working: relating this generic SFC to a non-generic function type can
    // infer a single member of the constraint, which then rejects the props.
    /** Tag name or component rendered for the close control. */
    // eslint-disable-next-line @typescript-eslint/no-duplicate-type-constituents -- see above
    as?: TTarget | GhostDrawerCloseElement
    /** Disables closing on click or keyboard activation. */
    disabled?: boolean
  } & /* @vue-ignore */ GhostAsAttributes<TTarget, 'button', 'as' | 'disabled'>
>()

const context = injectDialogPartsContext(
  ghostDrawerContextKey,
  'GhostDrawerClose',
  'GhostDrawer',
)
const hostRef = useTemplateRef('host')

const { closeAttrs, onClick, onKeydown, exposed } = useDialogClosePart(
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

defineExpose<GhostDrawerCloseExposed>(exposed)
</script>

<template>
  <component
    :is="as"
    ref="host"
    v-bind="closeAttrs"
    @vue:mounted="watchEarlyCancellation"
    @click="onClick"
    @keydown="onKeydown"
  >
    <slot />
  </component>
</template>
