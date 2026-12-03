<script setup lang="ts">
import {
  computed,
  inject,
  mergeProps,
  onBeforeUnmount,
  onMounted,
  useAttrs,
  useTemplateRef,
  watch,
} from 'vue'

import type { GhostHostAttributes } from './ghost-host-attributes'
import {
  ghostListboxContextKey,
  resolveListboxHtmlElement,
  type GhostListboxOptionElement,
  type GhostListboxOptionExposed,
  type GhostListboxOptionSlotProps,
  type ListboxOptionRecord,
} from './ghost-listbox'
import { useGhostId } from './use-ghost-id'

defineOptions({
  inheritAttrs: false,
})

const props = withDefaults(
  defineProps<
    {
      /** Host element. Use `li` inside a `ul` / `ol` root. */
      as?: GhostListboxOptionElement
      /** Identity of the option. Unique within the root; `''` is unsupported. */
      value: string
      /** Text used for typeahead; defaults to the trimmed text content. */
      textValue?: string | undefined
      /** The option cannot be focused or selected. */
      disabled?: boolean
    } & /* @vue-ignore */ GhostHostAttributes<'div'>
  >(),
  {
    as: 'div',
    textValue: undefined,
    disabled: false,
  },
)

defineSlots<{
  /** Option content; receives `selected`, `disabled`, `active`, and `focused`. */
  default(props: GhostListboxOptionSlotProps): unknown
}>()

const injected = inject(ghostListboxContextKey)
if (!injected) {
  throw new Error('GhostListboxOption must be used inside GhostListbox')
}
const listbox = injected

const attrs = useAttrs()
const hostRef = useTemplateRef<HTMLElement>('host')
const element = computed<HTMLElement | null>(() =>
  resolveListboxHtmlElement(hostRef.value),
)
const defaultId = useGhostId('ghost-listbox-option')

function createRecord(): ListboxOptionRecord {
  return {
    value: props.value,
    getElement: () => element.value,
    isDisabled: () => props.disabled,
    // Read lazily at typeahead time, so content updates are always current.
    getTextValue: () =>
      props.textValue ?? element.value?.textContent.trim() ?? '',
  }
}

// Registration runs in setup (not onMounted) so the server render and the
// hydration render see the same registry when choosing the tab stop.
let record = createRecord()
let unregister = listbox.registerOption(record)

watch(
  () => props.value,
  () => {
    unregister()
    record = createRecord()
    unregister = listbox.registerOption(record)
  },
)

onMounted(() => {
  // The element now has a document position for rendered-order rules.
  listbox.notifyOptionMounted()
})

onBeforeUnmount(() => {
  unregister()
})

const selected = computed(() => listbox.isSelected(props.value))
const disabled = computed(() => listbox.isOptionDisabled(props.value, record))
const active = computed(
  () => !disabled.value && listbox.activeValue.value === props.value,
)
// focusedValue is only a string, so a later duplicate (disabled, never the
// owner) must not read it as its own focus.
const focused = computed(
  () => !disabled.value && listbox.focusedValue.value === props.value,
)

const slotProps = computed<GhostListboxOptionSlotProps>(() => ({
  selected: selected.value,
  disabled: disabled.value,
  active: active.value,
  focused: focused.value,
}))

const optionAttrs = computed(() => {
  const custom = attrs['id']
  const own: Record<string, unknown> = {
    id:
      typeof custom === 'string' && custom.length > 0
        ? custom
        : defaultId.value,
    class: 'ghost-listbox-option',
    role: 'option',
    // The listbox renders the roving tab stop itself (no aria-activedescendant).
    tabindex: active.value ? 0 : -1,
    'aria-selected': selected.value ? 'true' : 'false',
    'aria-disabled': disabled.value ? 'true' : undefined,
    'data-part': 'option',
    'data-state': selected.value ? 'checked' : undefined,
    'data-disabled': disabled.value ? '' : undefined,
    'data-value': props.value,
  }
  // Consumer class/style merge; consumer listeners stay on the element and
  // run before the listbox's delegated handlers on the root.
  return mergeProps(attrs, own)
})

defineExpose<GhostListboxOptionExposed>({
  get element() {
    return element.value
  },
  focus(options?: FocusOptions) {
    element.value?.focus(options)
  },
  blur() {
    element.value?.blur()
  },
})
</script>

<template>
  <component :is="as" ref="host" v-bind="optionAttrs">
    <slot v-bind="slotProps" />
  </component>
</template>
