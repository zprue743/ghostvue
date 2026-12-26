<script
  setup
  lang="ts"
  generic="TTarget extends GhostSegmentedControlItemElement = 'button'"
>
import {
  computed,
  inject,
  onUnmounted,
  useAttrs,
  useTemplateRef,
  watch,
} from 'vue'

import { disabledClickGuard } from './disabled-click-guard'
import type { GhostAsAttributes } from './ghost-host-attributes'
import {
  ghostSegmentedControlContextKey,
  resolveSegmentedControlHtmlElement,
  type GhostSegmentedControlItemElement,
  type GhostSegmentedControlItemExposed,
} from './ghost-segmented-control'
import { createRegistrationOwner } from './registration-owner'
import { useGhostId } from './use-ghost-id'

defineOptions({
  inheritAttrs: false,
})

const {
  as = 'button',
  value,
  // eslint-disable-next-line @typescript-eslint/no-useless-default-assignment -- keeps the default in the manifest
  disabled = false,
} = defineProps<
  {
    /** Tag name or component for the segment control. */
    // eslint-disable-next-line @typescript-eslint/no-duplicate-type-constituents -- keeps `h()` working, see docs/standards/typescript.md#polymorphic-as
    as?: TTarget | GhostSegmentedControlItemElement
    /** Stable value for this item in the group model. */
    value: string
    /** Disables toggling and roving focus for this item. */
    disabled?: boolean
  } & /* @vue-ignore */ GhostAsAttributes<
    TTarget,
    'button',
    'as' | 'value' | 'disabled'
  >
>()

const context = inject(ghostSegmentedControlContextKey)
if (!context) {
  throw new Error(
    'GhostSegmentedControlItem must be used inside GhostSegmentedControl',
  )
}
const group = context

const attrs = useAttrs()
const hostRef = useTemplateRef('host')
const element = computed(() =>
  resolveSegmentedControlHtmlElement(hostRef.value),
)

const isNativeButtonTag = computed(() => as === 'button')
const isComponentHost = computed(() => typeof as !== 'string')

const defaultItemId = useGhostId('ghost-segmented-control-item')
const itemId = computed(() => {
  const custom = attrs['id']
  return typeof custom === 'string' && custom.length > 0
    ? custom
    : defaultItemId.value
})

const itemDisabled = computed(() => disabled || group.groupDisabled.value)

const owner = createRegistrationOwner(group.registerItem)
owner.claim(value)

// Synchronous registration keeps indicator CSS variables correct during SSR.
group.registerItem(value, itemDisabled.value)

watch([() => value, () => itemDisabled.value], ([value, disabled]) => {
  group.registerItem(value, disabled)
})

watch(
  () => itemDisabled.value,
  (disabled) => {
    group.setItemDisabled(value, disabled)
  },
)

watch(
  () => value,
  (value, previous) => {
    if (owner.release(previous)) {
      group.unregisterItem(previous)
    }
    owner.claim(value)
    group.registerItem(value, itemDisabled.value)
  },
)

onUnmounted(() => {
  if (owner.release(value)) {
    group.unregisterItem(value)
  }
})

const pressed = computed(() => group.isPressed(value))

const receivesTabStop = computed(
  () => !itemDisabled.value && group.tabStopValue.value === value,
)

const itemAttrs = computed(() => {
  const rest: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(attrs)) {
    if (
      key !== 'id' &&
      key !== 'type' &&
      key !== 'role' &&
      key !== 'class' &&
      key !== 'tabindex' &&
      key !== 'onClick' &&
      key !== 'onKeydown'
    ) {
      rest[key] = value
    }
  }

  const customType = attrs['type']
  const customRole = attrs['role']
  const customTabindex = attrs['tabindex']
  const extraClass = attrs.class

  const base: Record<string, unknown> = {
    ...rest,
    ...disabledClickGuard(itemDisabled.value),
    id: itemId.value,
    class: extraClass
      ? ['ghost-segmented-control-item', extraClass]
      : 'ghost-segmented-control-item',
    'data-ghost-segmented-control-value': value,
    'aria-pressed': pressed.value ? 'true' : 'false',
    'data-part': 'item',
    'data-ghost-segmented-control': '',
    'data-state': pressed.value ? 'on' : 'off',
  }

  if (isNativeButtonTag.value) {
    base['type'] = customType ?? 'button'
    base['disabled'] = itemDisabled.value || undefined
  } else if (isComponentHost.value) {
    base['disabled'] = itemDisabled.value
    if (customType !== undefined) {
      base['type'] = customType
    }
  } else {
    base['role'] = customRole ?? 'button'
    base['tabindex'] = customTabindex ?? (receivesTabStop.value ? 0 : -1)
    if (itemDisabled.value) {
      base['aria-disabled'] = 'true'
    }
  }

  return base
})

function invokeAttrHandler(handler: unknown, event: Event): void {
  if (typeof handler === 'function') {
    ;(handler as (event: Event) => void)(event)
  } else if (Array.isArray(handler)) {
    for (const fn of handler) {
      if (typeof fn === 'function') {
        ;(fn as (event: Event) => void)(event)
      }
    }
  }
}

function handleClick(event: MouseEvent): void {
  if (itemDisabled.value) {
    event.preventDefault()
    event.stopImmediatePropagation()
    return
  }
  invokeAttrHandler(attrs['onClick'], event)
  if (event.defaultPrevented) {
    return
  }
  group.toggle(value)
}

function handleKeydown(event: KeyboardEvent): void {
  if (!itemDisabled.value) {
    invokeAttrHandler(attrs['onKeydown'], event)
  }
  if (event.key !== 'Enter' && event.key !== ' ') {
    return
  }
  if (itemDisabled.value) {
    event.preventDefault()
    return
  }
  if (event.defaultPrevented) {
    return
  }
  const el = element.value
  if (el instanceof HTMLButtonElement) {
    return
  }
  if (
    event.key === 'Enter' &&
    el instanceof HTMLAnchorElement &&
    el.hasAttribute('href')
  ) {
    return
  }
  event.preventDefault()
  group.toggle(value)
}

defineExpose<GhostSegmentedControlItemExposed>({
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
    :is="as"
    ref="host"
    v-bind="itemAttrs"
    @click="handleClick"
    @keydown="handleKeydown"
  >
    <slot />
  </component>
</template>
