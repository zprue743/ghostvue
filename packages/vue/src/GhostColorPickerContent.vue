<script setup lang="ts">
import {
  computed,
  inject,
  provide,
  shallowRef,
  useTemplateRef,
  watch,
} from 'vue'

import {
  ghostColorPickerContextKey,
  type GhostColorPickerPartExposed,
} from './ghost-color-picker'
import type { GhostHostAttributes } from './ghost-host-attributes'
import {
  ghostPopoverContextKey,
  type GhostPopoverContentExposed,
  type GhostPopoverFlipOptions,
  type GhostPopoverOffsetOptions,
  type GhostPopoverPlacement,
  type GhostPopoverShiftOptions,
  type GhostPopoverStrategy,
} from './ghost-popover'
import type { GhostPortalTarget } from './ghost-portal'
import GhostPopoverContent from './GhostPopoverContent.vue'
import {
  useComboboxDialogLabel,
  type ComboboxDialogLabel,
} from './use-combobox-dialog-trigger'

withDefaults(
  defineProps<
    {
      /** Preferred placement relative to the trigger. */
      placement?: GhostPopoverPlacement
      /** Distance from the trigger, in pixels or as Floating UI offsets. */
      offset?: GhostPopoverOffsetOptions | boolean | undefined
      /**
       * Moves the content to the other side when it would overflow.
       * With `true`, it counts the last 8px before the edge as full.
       */
      flip?: boolean | GhostPopoverFlipOptions
      /**
       * Moves the content sideways to keep it in view.
       * With `true`, it stays 8px away from the edge.
       */
      shift?: boolean | GhostPopoverShiftOptions
      /** CSS positioning strategy. */
      strategy?: GhostPopoverStrategy
      /** Renders the content in `portalTo` instead of in place. */
      portal?: boolean
      /**
       * Where the open content is rendered. When not set, the nearest
       * `GhostConfigProvider` decides, then `'body'`.
       */
      portalTo?: GhostPortalTarget | undefined
    } & /* @vue-ignore */ GhostHostAttributes<'div'>
  >(),
  {
    placement: 'bottom',
    offset: undefined,
    flip: true,
    shift: true,
    strategy: 'absolute',
    portal: true,
    portalTo: undefined,
  },
)
defineSlots<{ default?(): unknown }>()

const context = inject(ghostColorPickerContextKey)
if (!context) {
  throw new Error(
    'GhostColorPickerContent must be used inside GhostColorPicker',
  )
}
const { isOpen, open, close, triggerElement, contentId } = context

const openedAtMount = shallowRef(isOpen.value)
watch(isOpen, (next) => {
  if (!next) openedAtMount.value = false
})

// The popover's own content, driven by the state of the color picker.
const ignore = () => undefined
provide(ghostPopoverContextKey, {
  isOpen,
  open,
  close,
  toggle: () => {
    if (isOpen.value) close()
    else open()
  },
  defaultTriggerId: context.defaultTriggerId,
  defaultContentId: context.defaultContentId,
  triggerId: context.defaultTriggerId,
  contentId: computed(() => contentId.value ?? context.defaultContentId.value),
  triggerRegistered: computed(() => triggerElement.value !== null),
  triggerElement,
  openedAtMount,
  setTriggerElement: ignore,
  setTriggerId: ignore,
  setTriggerRegistered: ignore,
  setContentId(id) {
    contentId.value = id
  },
})

const label = useComboboxDialogLabel(context)
// The popover would otherwise take its name from the trigger, whose text is
// the color. `null` renders nothing and still counts as a name.
const noName = { 'aria-labelledby': null } as unknown as ComboboxDialogLabel
function naming(): ComboboxDialogLabel {
  const own = label()
  return own['aria-labelledby'] ? own : { ...own, ...noName }
}

const popover = useTemplateRef<GhostPopoverContentExposed>('popover')
defineExpose<GhostColorPickerPartExposed>({
  get element() {
    return popover.value?.element ?? null
  },
})
</script>

<template>
  <GhostPopoverContent
    ref="popover"
    v-bind="naming()"
    class="ghost-color-picker-content"
    :placement="placement"
    :offset="offset"
    :flip="flip"
    :shift="shift"
    :strategy="strategy"
    :portal="portal"
    :portal-to="portalTo"
  >
    <slot />
  </GhostPopoverContent>
</template>
