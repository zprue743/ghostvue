<script setup lang="ts">
import {
  computed,
  inject,
  onBeforeUnmount,
  onMounted,
  useAttrs,
  useTemplateRef,
  watch,
  nextTick,
} from 'vue'

import {
  ghostComboboxContextKey,
  resolveComboboxHtmlElement,
  type GhostComboboxContext,
  type GhostComboboxOptionElement,
  type GhostComboboxOptionExposed,
} from './ghost-combobox'
import type { GhostHostAttributes } from './ghost-host-attributes'
import { useGhostId } from './use-ghost-id'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<
    {
      value: string
      disabled?: boolean
      textValue?: string | undefined
      as?: GhostComboboxOptionElement | undefined
    } & /* @vue-ignore */ GhostHostAttributes<'div'>
  >(),
  {
    disabled: false,
    textValue: undefined,
    as: undefined,
  },
)

const injected = inject(ghostComboboxContextKey)
if (!injected) {
  throw new Error('GhostComboboxOption must be used inside GhostCombobox')
}
const context: GhostComboboxContext = injected

const attrs = useAttrs()
const hostRef = useTemplateRef('host')
const optionId = useGhostId('ghost-combobox-option')

const element = computed(() => resolveComboboxHtmlElement(hostRef.value))

function resolveTextValue(): string {
  return props.textValue ?? element.value?.textContent.trim() ?? props.value
}

function getElement(): HTMLElement | null {
  return element.value
}

const registered = { value: false }

function syncRegistration(): void {
  const text = resolveTextValue()
  const optionDisabled = props.disabled
  if (!registered.value) {
    context.registerOption(
      props.value,
      text,
      optionDisabled,
      optionId.value,
      getElement,
    )
    registered.value = true
    return
  }
  context.setOptionTextValue(props.value, text)
  context.setOptionDisabled(props.value, optionDisabled)
}

/*
 * A `v-for` keyed by index reuses this instance for another option, so `value`
 * can change in place. The old value leaves before the update and the new one
 * registers after it: options that swap values would otherwise remove each
 * other's fresh record.
 */
watch(
  () => props.value,
  (_value, previous) => {
    context.unregisterOption(previous)
    registered.value = false
  },
)

watch(
  () => props.disabled,
  () => {
    if (registered.value) {
      syncRegistration()
    }
  },
)

/*
 * DOM text is not reactive, so without `textValue` the registered label has to
 * be re-read when the rendered text changes in place (a locale switch, or text
 * resolved by a component inside the slot, which never updates this one).
 */
watch(
  [element, () => props.textValue, () => props.value],
  ([el, textValue], _previous, onCleanup) => {
    syncRegistration()
    if (
      !el ||
      textValue !== undefined ||
      typeof MutationObserver !== 'function'
    ) {
      return
    }
    const observer = new MutationObserver(syncRegistration)
    observer.observe(el, {
      childList: true,
      characterData: true,
      subtree: true,
    })
    onCleanup(() => {
      observer.disconnect()
    })
  },
  { flush: 'post' },
)

// A parent can remove this option before the tick after its mount. Registering
// then would leave an option that nothing removes and the keyboard can choose.
let unmounted = false

onMounted(() => {
  void nextTick(() => {
    if (!unmounted) {
      syncRegistration()
    }
  })
})

// Before the update's registrations, which may hand this value to another option.
onBeforeUnmount(() => {
  unmounted = true
  context.unregisterOption(props.value)
})

const isHighlighted = computed(
  () => context.activeOptionValue.value === props.value,
)

const optionAttrs = computed(() => {
  const selected = context.isSelected(props.value)
  const optionDisabled = context.isOptionDisabled(props.value)
  const rest: Record<string, unknown> = { ...attrs }

  return {
    ...rest,
    id: optionId.value,
    role: 'option',
    'aria-selected': selected ? 'true' : 'false',
    'data-part': 'option',
    'data-state': selected
      ? 'checked'
      : isHighlighted.value
        ? 'active'
        : optionDisabled
          ? 'disabled'
          : undefined,
    'data-value': props.value,
    'data-highlighted': isHighlighted.value ? '' : undefined,
    tabindex: -1,
    'aria-disabled': optionDisabled ? 'true' : undefined,
  }
})

function handlePointerDown(event: PointerEvent): void {
  event.preventDefault()
}

function handleClick(event: MouseEvent): void {
  if (context.isOptionDisabled(props.value)) {
    event.preventDefault()
    return
  }
  context.select(props.value)
  context.inputElement.value?.focus({ preventScroll: true })
}

function handlePointerMove(): void {
  if (context.isOptionDisabled(props.value)) {
    return
  }
  context.setActiveOptionByValue(props.value)
}

defineExpose<GhostComboboxOptionExposed>({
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
  <component
    :is="as ?? 'div'"
    ref="host"
    v-bind="optionAttrs"
    @pointerdown="handlePointerDown"
    @click="handleClick"
    @pointermove="handlePointerMove"
  >
    <slot />
  </component>
</template>
