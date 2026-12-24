<script
  setup
  lang="ts"
  generic="TTarget extends GhostTooltipTriggerElement = 'button'"
>
import {
  computed,
  inject,
  onUnmounted,
  useAttrs,
  useTemplateRef,
  watch,
} from 'vue'

import type { GhostAsAttributes } from './ghost-host-attributes'
import {
  ghostTooltipContextKey,
  mergeTooltipDescribedBy,
  resolveTooltipHtmlElement,
  type GhostTooltipTriggerElement,
  type GhostTooltipTriggerExposed,
} from './ghost-tooltip'
import { isNativeLinkHost } from './hover-trigger-host'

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
    // `| GhostTooltipTriggerElement` keeps `h(Component, props)` and `mount()`
    // working: relating this generic SFC to a non-generic function type can
    // infer a single member of the constraint, which then rejects the props.
    /** Tag name or component rendered for the trigger control. */
    // eslint-disable-next-line @typescript-eslint/no-duplicate-type-constituents -- see above
    as?: TTarget | GhostTooltipTriggerElement
    /** Prevents scheduling show on hover or focus when `true`. A native link trigger (`as="a"` with an `href`) still navigates. */
    disabled?: boolean
  } & /* @vue-ignore */ GhostAsAttributes<TTarget, 'button', 'as' | 'disabled'>
>()

const injected = inject(ghostTooltipContextKey)
if (!injected) {
  throw new Error('GhostTooltipTrigger must be used inside GhostTooltip')
}
const context = injected

const attrs = useAttrs()
const hostRef = useTemplateRef('host')

const element = computed(() => resolveTooltipHtmlElement(hostRef.value))

const isNativeButtonTag = computed(() => as === 'button')
const isComponentHost = computed(() => typeof as !== 'string')
const isLinkHost = computed(() => isNativeLinkHost(as, attrs['href']))

const triggerId = computed(() => {
  const custom = attrs['id']
  return typeof custom === 'string' && custom.length > 0
    ? custom
    : context.defaultTriggerId.value
})

context.setTriggerRegistered(true)

watch(
  triggerId,
  (id) => {
    context.setTriggerId(id === context.defaultTriggerId.value ? null : id)
  },
  { immediate: true },
)

watch(
  element,
  (el) => {
    context.setTriggerElement(el)
  },
  { immediate: true, flush: 'post' },
)

onUnmounted(() => {
  context.setTriggerElement(null)
  context.setTriggerId(null)
  context.setTriggerRegistered(false)
})

const triggerAttrs = computed(() => {
  const rest: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(attrs)) {
    if (
      key !== 'id' &&
      key !== 'type' &&
      key !== 'role' &&
      key !== 'tabindex' &&
      key !== 'aria-describedby' &&
      key !== 'onPointerenter' &&
      key !== 'onPointerleave' &&
      key !== 'onFocusin' &&
      key !== 'onFocusout'
    ) {
      rest[key] = value
    }
  }

  const customType = attrs['type']
  const customRole = attrs['role']
  const customTabindex = attrs['tabindex']
  const describedBy = mergeTooltipDescribedBy(
    attrs['aria-describedby'],
    context.contentId.value,
    context.isOpen.value,
  )

  const base: Record<string, unknown> = {
    ...rest,
    id: triggerId.value,
    'data-part': 'trigger',
    'data-state': context.isOpen.value ? 'open' : 'closed',
  }

  if (describedBy !== undefined) {
    base['aria-describedby'] = describedBy
  }

  if (isNativeButtonTag.value) {
    base['type'] = customType ?? 'button'
    base['disabled'] = disabled
  } else if (isComponentHost.value) {
    base['disabled'] = disabled
    if (customType !== undefined) {
      base['type'] = customType
    }
  } else if (isLinkHost.value) {
    // No `aria-disabled` either: a disabled trigger only stops the tooltip,
    // and the link still navigates.
    if (customRole !== undefined) {
      base['role'] = customRole
    }
    if (customTabindex !== undefined) {
      base['tabindex'] = customTabindex
    }
  } else {
    base['role'] = customRole ?? 'button'
    base['tabindex'] = customTabindex ?? (disabled ? undefined : 0)
    if (disabled) {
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

function handlePointerEnter(event: PointerEvent): void {
  if (disabled) {
    return
  }
  invokeAttrHandler(attrs['onPointerenter'], event)
  if (event.defaultPrevented) {
    return
  }
  context.notifyTriggerPointerEnter()
}

function handlePointerLeave(event: PointerEvent): void {
  invokeAttrHandler(attrs['onPointerleave'], event)
  if (event.defaultPrevented) {
    return
  }
  context.notifyTriggerPointerLeave()
}

function handleFocusIn(event: FocusEvent): void {
  if (disabled) {
    return
  }
  invokeAttrHandler(attrs['onFocusin'], event)
  if (event.defaultPrevented) {
    return
  }
  context.notifyTriggerFocusIn()
}

function handleFocusOut(event: FocusEvent): void {
  invokeAttrHandler(attrs['onFocusout'], event)
  if (event.defaultPrevented) {
    return
  }
  const next = event.relatedTarget
  const el = element.value
  if (el && next instanceof Node && el.contains(next)) {
    return
  }
  context.notifyTriggerFocusOut()
}

defineExpose<GhostTooltipTriggerExposed>({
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
    @pointerenter="handlePointerEnter"
    @pointerleave="handlePointerLeave"
    @focusin="handleFocusIn"
    @focusout="handleFocusOut"
  >
    <slot />
  </component>
</template>
