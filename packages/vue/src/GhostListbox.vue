<script setup lang="ts" generic="Multiple extends boolean = false">
import {
  computed,
  onMounted,
  onUnmounted,
  provide,
  useAttrs,
  useTemplateRef,
  watch,
} from 'vue'

import { logGhostCode } from './dev-codes'
import type { GhostHostAttributes } from './ghost-host-attributes'
import {
  ghostListboxContextKey,
  resolveListboxHtmlElement,
  type GhostListboxExposed,
  type GhostListboxModelValue,
  type GhostListboxProps,
  type GhostListboxSlotProps,
} from './ghost-listbox'
import { useListboxRoot } from './use-listbox-root'

// Fallthrough attrs bind before the owned attributes in the template so the
// roving `tabindex` and ARIA state win; class, style, and listeners merge.
defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<
    GhostListboxProps<Multiple> & /* @vue-ignore */ GhostHostAttributes<'div'>
  >(),
  {
    as: 'div',
    modelValue: undefined,
    defaultValue: undefined,
    selectionFollowsFocus: false,
    selectionBehavior: 'toggle',
    orientation: 'vertical',
    loop: false,
    disabled: false,
  },
)

const emit = defineEmits<{
  /**
   * Selected value: `string | undefined` in single mode, a new `string[]` in
   * multiple mode. Emitted once per selection gesture. Leave `modelValue`
   * `undefined` for an uncontrolled selection seeded by `defaultValue`.
   */
  'update:modelValue': [value: GhostListboxModelValue<Multiple>]
}>()

defineSlots<{
  /** `GhostListboxOption` and `GhostListboxGroup` children. */
  default(props: GhostListboxSlotProps): unknown
}>()

const attrs = useAttrs()
const hostRef = useTemplateRef<HTMLElement>('host')
const element = computed<HTMLElement | null>(() =>
  resolveListboxHtmlElement(hostRef.value),
)

// The selection shape is fixed at setup, as in GhostSelect: a later change
// logs GHOST034 and is ignored.
// Vue casts a present Boolean attribute before setup; only omission is unset.
function isMultiple(flag: boolean | undefined): boolean {
  return flag === true
}
const initialMultiple = isMultiple(props.multiple)

if (process.env.NODE_ENV !== 'production') {
  watch(
    () => isMultiple(props.multiple),
    (next) => {
      if (next !== initialMultiple) {
        logGhostCode('GHOST034', {
          initial: String(initialMultiple),
          next: String(next),
        })
      }
    },
  )
}

const listbox = useListboxRoot<Multiple>({
  multiple: initialMultiple,
  modelValue: () => props.modelValue,
  defaultValue: () => props.defaultValue,
  selectionFollowsFocus: () => props.selectionFollowsFocus,
  selectionBehavior: () => props.selectionBehavior,
  orientation: () => props.orientation,
  loop: () => props.loop,
  disabled: () => props.disabled,
  hostTag: () => props.as,
  rootElement: element,
  onValueChange: (value) => {
    emit('update:modelValue', value)
  },
})

provide(ghostListboxContextKey, listbox.context)

// Listeners attach after mount (SSR-safe) and after Vue's own invokers, so
// consumer `onKeydown` / `onClick` / `onMousedown` on the root or an option
// run first and `preventDefault()` opts out of listbox handling.
let stopListenerWatch: (() => void) | undefined

onMounted(() => {
  if (
    process.env.NODE_ENV !== 'production' &&
    attrs['aria-label'] === undefined &&
    attrs['aria-labelledby'] === undefined
  ) {
    logGhostCode('GHOST030')
  }
  stopListenerWatch = watch(
    element,
    (host, _previous, onCleanup) => {
      if (!host) {
        return
      }
      host.addEventListener('keydown', listbox.handleKeydown)
      host.addEventListener('pointerdown', listbox.handlePointerdown)
      host.addEventListener('mousedown', listbox.handleMousedown)
      host.addEventListener('click', listbox.handleClick)
      host.addEventListener('focusin', listbox.handleFocusIn)
      host.addEventListener('focusout', listbox.handleFocusOut)
      onCleanup(() => {
        host.removeEventListener('keydown', listbox.handleKeydown)
        host.removeEventListener('pointerdown', listbox.handlePointerdown)
        host.removeEventListener('mousedown', listbox.handleMousedown)
        host.removeEventListener('click', listbox.handleClick)
        host.removeEventListener('focusin', listbox.handleFocusIn)
        host.removeEventListener('focusout', listbox.handleFocusOut)
      })
    },
    { immediate: true },
  )
})

onUnmounted(() => {
  stopListenerWatch?.()
})

const slotProps = computed<GhostListboxSlotProps>(() => ({
  selectedValues: listbox.selectedValues.value,
  activeValue: listbox.activeValue.value,
}))

defineExpose<GhostListboxExposed>({
  get element() {
    return element.value
  },
  focus(options?: FocusOptions) {
    listbox.focusTabStop(options)
  },
  focusOption(value: string, options?: FocusOptions) {
    return listbox.focusOption(value, options)
  },
  blur() {
    // DOM focus usually rests on the active option, not the root.
    const root = element.value
    const active = root?.ownerDocument.activeElement
    if (root && active instanceof HTMLElement && root.contains(active)) {
      active.blur()
    }
  },
})
</script>

<template>
  <component
    :is="as"
    ref="host"
    class="ghost-listbox"
    v-bind="attrs"
    role="listbox"
    :aria-orientation="orientation"
    :aria-multiselectable="initialMultiple ? 'true' : undefined"
    :aria-disabled="disabled ? 'true' : undefined"
    :tabindex="listbox.rootTabbable.value ? 0 : undefined"
    data-part="listbox"
    :data-orientation="orientation"
    :data-multiple="initialMultiple ? '' : undefined"
    :data-disabled="disabled ? '' : undefined"
  >
    <slot v-bind="slotProps" />
  </component>
</template>
