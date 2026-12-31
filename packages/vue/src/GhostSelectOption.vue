<script
  setup
  lang="ts"
  generic="TTarget extends GhostSelectOptionElement = 'div'"
>
import {
  computed,
  inject,
  onBeforeUnmount,
  onMounted,
  onUpdated,
  useAttrs,
  useTemplateRef,
  watch,
  nextTick,
} from 'vue'

import { disabledClickGuard } from './disabled-click-guard'
import type { GhostAsAttributes } from './ghost-host-attributes'
import {
  ghostSelectContextKey,
  resolveSelectHtmlElement,
  type GhostSelectContext,
  type GhostSelectOptionElement,
  type GhostSelectOptionExposed,
} from './ghost-select'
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
    as?: TTarget | GhostSelectOptionElement | undefined
  } & /* @vue-ignore */ GhostAsAttributes<
    TTarget,
    'div',
    'value' | 'disabled' | 'textValue' | 'as'
  >
>()

const injected = inject(ghostSelectContextKey)
if (!injected) {
  throw new Error('GhostSelectOption must be used inside GhostSelect')
}
const context: GhostSelectContext = injected

const attrs = useAttrs()
const hostRef = useTemplateRef('host')
const optionId = useGhostId('ghost-select-option')

const element = computed(() => resolveSelectHtmlElement(hostRef.value))

function resolveOptionTextValue(): string {
  if (textValue !== undefined) {
    return textValue
  }
  const el = element.value
  return el?.textContent.trim() ?? value
}

function getElement(): HTMLElement | null {
  return element.value
}

const registered = { value: false }
let textObserver: MutationObserver | undefined

function disconnectTextObserver(): void {
  textObserver?.disconnect()
  textObserver = undefined
}

function connectTextObserver(el: HTMLElement | null): void {
  disconnectTextObserver()
  if (
    !el ||
    textValue !== undefined ||
    typeof MutationObserver !== 'function'
  ) {
    return
  }
  textObserver = new MutationObserver(() => {
    syncRegistration()
  })
  textObserver.observe(el, {
    childList: true,
    characterData: true,
    subtree: true,
  })
}

function syncRegistration(): void {
  const text = resolveOptionTextValue()
  const optionDisabled = disabled
  if (!registered.value) {
    context.registerOption(value, text, optionDisabled, getElement)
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

watch(
  [element, () => textValue, () => value],
  ([el]) => {
    connectTextObserver(el)
    syncRegistration()
  },
  { flush: 'post' },
)

// A parent can remove this option before the tick after its mount. Registering
// then would leave an option that nothing removes and the keyboard can choose.
let unmounted = false

onMounted(() => {
  void nextTick(() => {
    if (!unmounted) {
      connectTextObserver(element.value)
      syncRegistration()
    }
  })
})

onUpdated(() => {
  syncRegistration()
})

onBeforeUnmount(() => {
  const el = element.value
  const listbox = context.contentElement.value
  if (
    !context.isOpen.value ||
    !el ||
    !listbox ||
    (document.activeElement !== el && !el.contains(document.activeElement))
  ) {
    return
  }
  // Snapshot sibling positions before Vue removes `el` from the listbox, then
  // move focus after the patch completes so simultaneous unmounts are settled.
  const allOptions = [
    ...listbox.querySelectorAll<HTMLElement>('[role="option"]'),
  ]
  const index = allOptions.indexOf(el)
  if (index < 0) {
    return
  }
  const neighbors = [
    ...allOptions.slice(index + 1),
    ...allOptions.slice(0, index).reverse(),
  ]
  const removedValue = value
  void nextTick(() => {
    if (
      !context.isOpen.value ||
      !listbox.isConnected ||
      context.contentElement.value !== listbox
    ) {
      return
    }
    const active = document.activeElement
    if (listbox.contains(active) || active === context.triggerElement.value) {
      return
    }
    const enabled = [
      ...listbox.querySelectorAll<HTMLElement>(
        '[role="option"]:not([aria-disabled="true"])',
      ),
    ]
    const target =
      // The same option under a new `key` or in another row, as after a
      // refetch: moving on from it would change what Enter selects.
      enabled.find((opt) => opt.dataset['value'] === removedValue) ??
      neighbors.find((opt) => enabled.includes(opt)) ??
      enabled[0] ??
      listbox
    target.focus({ preventScroll: true })
  })
})

// Before the update's registrations, which may hand this value to another option.
onBeforeUnmount(() => {
  unmounted = true
  disconnectTextObserver()
  context.unregisterOption(value)
})

const optionAttrs = computed(() => {
  const selected = context.isSelected(value)
  // The prop counts before the option has registered, a tick after its mount.
  const optionDisabled = disabled || context.isOptionDisabled(value)
  const rest: Record<string, unknown> = { ...attrs }

  return {
    ...rest,
    ...disabledClickGuard(optionDisabled),
    id: optionId.value,
    role: 'option',
    'aria-selected': selected ? 'true' : 'false',
    'data-part': 'option',
    'data-state': selected
      ? 'checked'
      : optionDisabled
        ? 'disabled'
        : undefined,
    'data-value': value,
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
  if (context.multiple) {
    element.value?.focus({ preventScroll: true })
  }
}

defineExpose<GhostSelectOptionExposed>({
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
  >
    <slot />
  </component>
</template>
