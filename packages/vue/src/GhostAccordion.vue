<script setup lang="ts" generic="Type extends GhostAccordionType = 'single'">
import {
  computed,
  onMounted,
  onUnmounted,
  provide,
  useTemplateRef,
  watch,
} from 'vue'

import {
  focusFirstEnabledAccordionTrigger,
  handleAccordionHeaderKeydown,
} from './accordion-header-keyboard'
import {
  ghostAccordionContextKey,
  resolveAccordionHtmlElement,
  type GhostAccordionExposed,
  type GhostAccordionHeadingLevel,
  type GhostAccordionModelValue,
  type GhostAccordionType,
  type GhostAccordionValue,
} from './ghost-accordion'
import type { GhostHostAttributes } from './ghost-host-attributes'
import { useGhostAccordion } from './use-ghost-accordion'

// Explicit `modelValue: undefined` preserves uncontrolled mode in useControllableState.
const props = withDefaults(
  defineProps<
    {
      /**
       * Single or multiple expanded panels. Sets the `update:modelValue`
       * payload: a `string` or `undefined`, or a `string[]` in multiple mode.
       */
      // The SFC compiler reads the runtime type from the union, not from `Type`.
      // eslint-disable-next-line @typescript-eslint/no-duplicate-type-constituents -- see above
      type?: Type & GhostAccordionType
      /** When `type` is `single`, allow closing the active panel. */
      collapsible?: boolean
      /** Controlled expansion value. Omit for uncontrolled mode. */
      modelValue?: GhostAccordionValue
      /** Initial expansion when `modelValue` is omitted. */
      defaultValue?: GhostAccordionValue
      /** Heading level wrapping each accordion trigger (`h1`–`h6`). */
      headingLevel?: GhostAccordionHeadingLevel
      /** Disables toggling on every item when `true`. */
      disabled?: boolean
    } & /* @vue-ignore */ GhostHostAttributes<'div'>
  >(),
  {
    // The generic default is `'single'` too; only the type needs help.
    type: 'single' as never,
    collapsible: false,
    modelValue: undefined,
    defaultValue: undefined,
    headingLevel: 3,
    disabled: false,
  },
)

const emit = defineEmits<{
  /** Emitted when the expansion value changes. */
  'update:modelValue': [value: GhostAccordionModelValue<Type>]
}>()

defineSlots<{
  default?(): unknown
}>()

const accordion = useGhostAccordion({
  type: () => props.type ?? 'single',
  collapsible: () => props.collapsible,
  modelValue: () => props.modelValue,
  defaultValue: () => props.defaultValue,
  onValueChange: (next) => {
    // Sound for the mode: `setItemOpen` builds an array in multiple mode and one
    // string or `undefined` otherwise.
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion -- vue-tsc needs the cast; ESLint compares only the constraints
    emit('update:modelValue', next as GhostAccordionModelValue<Type>)
  },
})

provide(ghostAccordionContextKey, {
  type: accordion.type,
  collapsible: accordion.collapsible,
  headingLevel: computed(() => props.headingLevel),
  disabled: computed(() => props.disabled),
  isItemOpen: accordion.isItemOpen,
  setItemOpen: accordion.setItemOpen,
  isItemDisabled: () => props.disabled,
})

const hostRef = useTemplateRef('host')
const element = computed(() => resolveAccordionHtmlElement(hostRef.value))

let stopKeydownWatch: (() => void) | undefined

onMounted(() => {
  stopKeydownWatch = watch(
    element,
    (host, _prev, onCleanup) => {
      if (!host) {
        return
      }
      const onKeyDown = (event: KeyboardEvent): void => {
        handleAccordionHeaderKeydown(event, host)
      }
      host.addEventListener('keydown', onKeyDown)
      onCleanup(() => {
        host.removeEventListener('keydown', onKeyDown)
      })
    },
    { immediate: true },
  )
})

onUnmounted(() => {
  stopKeydownWatch?.()
})

defineExpose<GhostAccordionExposed>({
  get element() {
    return element.value
  },
  focus(options?: FocusOptions) {
    const host = element.value
    if (!host) {
      return
    }
    focusFirstEnabledAccordionTrigger(host, options)
  },
  blur() {
    const host = element.value
    if (!host) {
      return
    }
    // The root `div` is not focusable, so focus usually sits on a trigger or
    // inside a panel. Blurring only the root would leave that focus in place;
    // remove focus from whatever descendant holds it, as pagination does.
    const active = host.ownerDocument.activeElement
    if (active instanceof HTMLElement && host.contains(active)) {
      active.blur()
    }
  },
})
</script>

<template>
  <div ref="host" class="ghost-accordion" data-part="root" data-ghost-accordion>
    <slot />
  </div>
</template>
