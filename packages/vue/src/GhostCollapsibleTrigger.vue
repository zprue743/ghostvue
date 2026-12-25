<script
  setup
  lang="ts"
  generic="TTarget extends GhostCollapsibleTriggerElement = 'button'"
>
import {
  computed,
  inject,
  onUnmounted,
  useAttrs,
  useTemplateRef,
  watch,
} from 'vue'

import {
  ghostCollapsibleContextKey,
  resolveCollapsibleHtmlElement,
  type GhostCollapsibleTriggerElement,
  type GhostCollapsibleTriggerExposed,
} from './ghost-collapsible'
import type { GhostAsAttributes } from './ghost-host-attributes'
import { createRegistrationOwner } from './registration-owner'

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
    // `| GhostCollapsibleTriggerElement` keeps `h(Component, props)` and `mount()`
    // working: relating this generic SFC to a non-generic function type can
    // infer a single member of the constraint, which then rejects the props.
    /** Tag name or component rendered for the trigger control. */
    // eslint-disable-next-line @typescript-eslint/no-duplicate-type-constituents -- see above
    as?: TTarget | GhostCollapsibleTriggerElement
    /** Disables toggling on click or keyboard activation. */
    disabled?: boolean
  } & /* @vue-ignore */ GhostAsAttributes<TTarget, 'button', 'as' | 'disabled'>
>()

const injected = inject(ghostCollapsibleContextKey)
if (!injected) {
  throw new Error(
    'GhostCollapsibleTrigger must be used inside GhostCollapsible',
  )
}
const context = injected

const attrs = useAttrs()
const hostRef = useTemplateRef('host')

const element = computed(() => resolveCollapsibleHtmlElement(hostRef.value))

const isNativeButtonTag = computed(() => as === 'button')
const isComponentHost = computed(() => typeof as !== 'string')

const isInteractionDisabled = computed(() => disabled || context.disabled.value)

const triggerId = computed(() => {
  const custom = attrs['id']
  return typeof custom === 'string' && custom.length > 0
    ? custom
    : context.defaultTriggerId.value
})

const owner = createRegistrationOwner(context)
owner.claim('trigger')
context.setTriggerRegistered(true)

watch(
  triggerId,
  (id) => {
    context.setTriggerId(id === context.defaultTriggerId.value ? null : id)
  },
  { immediate: true },
)

onUnmounted(() => {
  // A replacement trigger may already have registered.
  if (owner.release('trigger')) {
    context.setTriggerId(null)
    context.setTriggerRegistered(false)
  }
})

const triggerAttrs = computed(() => {
  const rest: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(attrs)) {
    if (
      key !== 'id' &&
      key !== 'type' &&
      key !== 'role' &&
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

  const base: Record<string, unknown> = {
    ...rest,
    id: triggerId.value,
    'aria-expanded': String(context.isOpen.value),
    'aria-controls': context.contentId.value,
    'data-part': 'trigger',
    'data-state': context.isOpen.value ? 'open' : 'closed',
  }

  if (isNativeButtonTag.value) {
    base['type'] = customType ?? 'button'
    base['disabled'] = isInteractionDisabled.value
  } else if (isComponentHost.value) {
    base['disabled'] = isInteractionDisabled.value
    if (customType !== undefined) {
      base['type'] = customType
    }
  } else {
    base['role'] = customRole ?? 'button'
    base['tabindex'] =
      customTabindex ?? (isInteractionDisabled.value ? undefined : 0)
    if (isInteractionDisabled.value) {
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
  if (isInteractionDisabled.value) {
    event.preventDefault()
    event.stopImmediatePropagation()
    return
  }
  invokeAttrHandler(attrs['onClick'], event)
  if (event.defaultPrevented) {
    return
  }
  context.toggle()
}

function handleKeydown(event: KeyboardEvent): void {
  if (!isInteractionDisabled.value) {
    invokeAttrHandler(attrs['onKeydown'], event)
  }
  if (event.key !== 'Enter' && event.key !== ' ') {
    return
  }
  if (isInteractionDisabled.value) {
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
  context.toggle()
}

defineExpose<GhostCollapsibleTriggerExposed>({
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
    class="ghost-collapsible-trigger"
    v-bind="triggerAttrs"
    @click="handleClick"
    @keydown="handleKeydown"
  >
    <slot />
  </component>
</template>
