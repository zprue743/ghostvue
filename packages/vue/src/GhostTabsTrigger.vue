<script
  setup
  lang="ts"
  generic="TTarget extends GhostTabsTriggerElement = 'button'"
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
  ghostTabsContextKey,
  resolveTabsHtmlElement,
  type GhostTabsTriggerElement,
  type GhostTabsTriggerExposed,
} from './ghost-tabs'
import { createRegistrationOwner } from './registration-owner'
import { trackReactiveReads } from './track-reactive-reads'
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
    /** Tag name or component rendered for the tab control. */
    // eslint-disable-next-line @typescript-eslint/no-duplicate-type-constituents -- keeps `h()` working, see docs/standards/typescript.md#polymorphic-as
    as?: TTarget | GhostTabsTriggerElement
    /** Stable value identifying this tab and its panel. */
    value: string
    /** Disables selection and removes the tab from roving focus. */
    disabled?: boolean
  } & /* @vue-ignore */ GhostAsAttributes<
    TTarget,
    'button',
    'as' | 'value' | 'disabled'
  >
>()

const context = inject(ghostTabsContextKey)
if (!context) {
  throw new Error('GhostTabsTrigger must be used inside GhostTabs')
}
const tabsContext = context

const attrs = useAttrs()
const hostRef = useTemplateRef('host')
const element = computed(() => resolveTabsHtmlElement(hostRef.value))

const isNativeButtonTag = computed(() => as === 'button')
const isComponentHost = computed(() => typeof as !== 'string')

const defaultTriggerId = useGhostId('ghost-tabs-trigger')
const triggerId = computed(() => {
  const custom = attrs['id']
  return typeof custom === 'string' && custom.length > 0
    ? custom
    : defaultTriggerId.value
})

const panelId = computed(() => {
  trackReactiveReads(tabsContext.registryVersion)
  return tabsContext.getPanelId(value)
})

const owner = createRegistrationOwner(tabsContext.registerTrigger)
owner.claim(value)

watch(
  [triggerId, () => disabled],
  ([id, disabled]) => {
    tabsContext.registerTrigger(value, id, disabled)
  },
  { immediate: true },
)

watch(
  () => disabled,
  (disabled) => {
    tabsContext.setTriggerDisabled(value, disabled)
  },
)

watch(
  () => value,
  (value, previous) => {
    if (owner.release(previous)) {
      tabsContext.unregisterTrigger(previous)
    }
    owner.claim(value)
    tabsContext.registerTrigger(value, triggerId.value, disabled)
  },
)

onUnmounted(() => {
  if (owner.release(value)) {
    tabsContext.unregisterTrigger(value)
  }
})

const active = computed(() => tabsContext.isSelected(value))

const receivesTabStop = computed(
  () => !disabled && tabsContext.tabStopValue.value === value,
)

const triggerAttrs = computed(() => {
  const rest: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(attrs)) {
    if (
      key !== 'id' &&
      key !== 'type' &&
      key !== 'role' &&
      key !== 'tabindex' &&
      key !== 'onClick' &&
      key !== 'onKeydown' &&
      key !== 'onFocus'
    ) {
      rest[key] = value
    }
  }

  const customType = attrs['type']
  const customTabindex = attrs['tabindex']
  const tabIndex = customTabindex ?? (receivesTabStop.value ? 0 : -1)

  const base: Record<string, unknown> = {
    ...rest,
    ...disabledClickGuard(disabled),
    id: triggerId.value,
    role: 'tab',
    // Keep the consumer class beside the part class instead of replacing it.
    class: ['ghost-tabs-trigger', attrs.class],
    tabindex: tabIndex,
    'data-ghost-tabs-value': value,
    'aria-selected': String(active.value),
    'data-part': 'trigger',
    'data-ghost-tabs': '',
    'data-state': active.value ? 'active' : 'inactive',
  }

  if (panelId.value) {
    base['aria-controls'] = panelId.value
  }

  if (isNativeButtonTag.value) {
    base['type'] = customType ?? 'button'
    base['disabled'] = disabled
  } else if (isComponentHost.value) {
    base['disabled'] = disabled
    if (customType !== undefined) {
      base['type'] = customType
    }
  } else if (disabled) {
    base['aria-disabled'] = 'true'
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
  if (disabled) {
    event.preventDefault()
    event.stopImmediatePropagation()
    return
  }
  invokeAttrHandler(attrs['onClick'], event)
  if (event.defaultPrevented) {
    return
  }
  tabsContext.select(value)
}

function handleFocus(event: FocusEvent): void {
  invokeAttrHandler(attrs['onFocus'], event)
  if (event.defaultPrevented || disabled) {
    return
  }
  if (tabsContext.activationMode.value === 'automatic') {
    tabsContext.select(value)
  }
}

function handleKeydown(event: KeyboardEvent): void {
  if (!disabled) {
    invokeAttrHandler(attrs['onKeydown'], event)
  }
  if (tabsContext.activationMode.value !== 'manual') {
    return
  }
  if (event.key !== 'Enter' && event.key !== ' ') {
    return
  }
  if (disabled) {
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
  tabsContext.select(value)
}

defineExpose<GhostTabsTriggerExposed>({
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
    v-bind="triggerAttrs"
    @click="handleClick"
    @focus="handleFocus"
    @keydown="handleKeydown"
  >
    <slot />
  </component>
</template>
