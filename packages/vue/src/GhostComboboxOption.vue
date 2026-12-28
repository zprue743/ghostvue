<script
  setup
  lang="ts"
  generic="TTarget extends GhostComboboxOptionElement = 'div'"
>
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

import { disabledClickGuard } from './disabled-click-guard'
import {
  ghostComboboxContextKey,
  resolveComboboxHtmlElement,
  type GhostComboboxContext,
  type GhostComboboxOptionElement,
  type GhostComboboxOptionExposed,
} from './ghost-combobox'
import type { GhostAsAttributes } from './ghost-host-attributes'
import { useGhostId } from './use-ghost-id'

defineOptions({ inheritAttrs: false })

const {
  value,
  // eslint-disable-next-line @typescript-eslint/no-useless-default-assignment -- keeps the default in the manifest
  disabled = false,
  // eslint-disable-next-line @typescript-eslint/no-useless-default-assignment -- satisfies vue/require-default-prop
  textValue = undefined,
  // eslint-disable-next-line @typescript-eslint/no-useless-default-assignment -- satisfies vue/require-default-prop
  as = undefined,
} = defineProps<
  {
    value: string
    disabled?: boolean
    textValue?: string | undefined
    // eslint-disable-next-line @typescript-eslint/no-duplicate-type-constituents -- keeps `h()` working, see docs/standards/typescript.md#polymorphic-as
    as?: TTarget | GhostComboboxOptionElement | undefined
  } & /* @vue-ignore */ GhostAsAttributes<
    TTarget,
    'div',
    'value' | 'disabled' | 'textValue' | 'as'
  >
>()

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
  return textValue ?? element.value?.textContent.trim() ?? value
}

function getElement(): HTMLElement | null {
  return element.value
}

const registered = { value: false }

function syncRegistration(): void {
  const text = resolveTextValue()
  const optionDisabled = disabled
  if (!registered.value) {
    context.registerOption(
      value,
      text,
      optionDisabled,
      optionId.value,
      getElement,
    )
    registered.value = true
    return
  }
  context.setOptionTextValue(value, text)
  context.setOptionDisabled(value, optionDisabled)
}

/*
 * A `v-for` keyed by index reuses this instance for another option, so `value`
 * can change in place. The old value leaves before the update and the new one
 * registers after it: options that swap values would otherwise remove each
 * other's fresh record.
 */
watch(
  () => value,
  (_value, previous) => {
    context.unregisterOption(previous)
    registered.value = false
  },
)

watch(
  () => disabled,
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
  [element, () => textValue, () => value],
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
  context.unregisterOption(value)
})

const isHighlighted = computed(() => context.activeOptionValue.value === value)

const optionAttrs = computed(() => {
  const selected = context.isSelected(value)
  const optionDisabled = context.isOptionDisabled(value)
  const rest: Record<string, unknown> = { ...attrs }

  return {
    ...rest,
    ...disabledClickGuard(optionDisabled),
    ...context.getOptionPosition(value),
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
    'data-value': value,
    'data-highlighted': isHighlighted.value ? '' : undefined,
    tabindex: -1,
    'aria-disabled': optionDisabled ? 'true' : undefined,
  }
})

function handlePointerDown(event: PointerEvent): void {
  event.preventDefault()
}

function handleClick(event: MouseEvent): void {
  if (context.isOptionDisabled(value)) {
    event.preventDefault()
    return
  }
  context.select(value)
  context.inputElement.value?.focus({ preventScroll: true })
}

function handlePointerMove(): void {
  if (context.isOptionDisabled(value)) {
    return
  }
  context.setActiveOptionByValue(value)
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
