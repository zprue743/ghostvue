<script
  setup
  lang="ts"
  generic="TTarget extends GhostHoverCardTriggerElement = 'button'"
>
import {
  computed,
  inject,
  onBeforeUnmount,
  onUnmounted,
  useAttrs,
  useTemplateRef,
  watch,
} from 'vue'

import type { GhostAsAttributes } from './ghost-host-attributes'
import {
  ghostHoverCardContextKey,
  resolveHoverCardHtmlElement,
  type GhostHoverCardTriggerElement,
  type GhostHoverCardTriggerExposed,
} from './ghost-hover-card'
import { isNativeLinkHost, isRenderedLink } from './hover-trigger-host'
import type { GhostSharedTrigger } from './shared-hover-triggers'
import { useGhostId } from './use-ghost-id'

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
  // Explicit, because `vue/require-default-prop` asks for one.
  // eslint-disable-next-line @typescript-eslint/no-useless-default-assignment
  triggerValue = undefined,
} = defineProps<
  {
    // `| GhostHoverCardTriggerElement` keeps `h(Component, props)` and `mount()`
    // working: relating this generic SFC to a non-generic function type can
    // infer a single member of the constraint, which then rejects the props.
    /** Tag name or component rendered for the trigger control. */
    // eslint-disable-next-line @typescript-eslint/no-duplicate-type-constituents -- see above
    as?: TTarget | GhostHoverCardTriggerElement
    /** Prevents scheduling show on hover or focus when `true`. A native link trigger (`as="a"` with an `href`) still navigates. */
    disabled?: boolean
    /** Lets several triggers share one card, and says what it is about while this trigger is active. Reaches the content slot as `value`. Whether it is set is read once, at setup. */
    triggerValue?: string | undefined
  } & /* @vue-ignore */ GhostAsAttributes<
    TTarget,
    'button',
    'as' | 'disabled' | 'triggerValue'
  >
>()

const injected = inject(ghostHoverCardContextKey)
if (!injected) {
  throw new Error('GhostHoverCardTrigger must be used inside GhostHoverCard')
}
const context = injected

// Read once: a trigger does not change between sharing and being the only one.
const shared = triggerValue === undefined ? undefined : context.sharedTriggers

const attrs = useAttrs()
const hostRef = useTemplateRef('host')

const element = computed(() => resolveHoverCardHtmlElement(hostRef.value))

const isNativeButtonTag = computed(() => as === 'button')
const isComponentHost = computed(() => typeof as !== 'string')
const isLinkHost = computed(() => isNativeLinkHost(as, attrs['href']))

const defaultTriggerId = shared
  ? useGhostId('ghost-hover-card-trigger')
  : context.defaultTriggerId

const triggerId = computed(() => {
  const custom = attrs['id']
  return typeof custom === 'string' && custom.length > 0
    ? custom
    : defaultTriggerId.value
})

const sharedTrigger: GhostSharedTrigger = {
  id: triggerId,
  element,
  value: () => triggerValue,
}

if (shared) {
  shared.register(sharedTrigger)
  watch(
    () => disabled,
    (isDisabled) => {
      if (isDisabled) shared.release(sharedTrigger)
    },
  )
  // Before the host leaves the document, so the card closes in the same flush.
  onBeforeUnmount(() => {
    shared.unregister(sharedTrigger)
  })
} else {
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
    // Also forgets the id, unless a replacement trigger has registered.
    context.setTriggerRegistered(false)
  })
}

// A computed of its own, so that a move re-renders two triggers and not all.
const isActive = computed(
  () =>
    context.isOpen.value &&
    (shared === undefined || shared.activeTrigger.value === sharedTrigger),
)

const triggerAttrs = computed(() => {
  const rest: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(attrs)) {
    if (
      key !== 'id' &&
      key !== 'type' &&
      key !== 'role' &&
      key !== 'tabindex' &&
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

  const base: Record<string, unknown> = {
    ...rest,
    id: triggerId.value,
    'aria-haspopup': 'dialog',
    'aria-expanded': String(isActive.value),
    'data-part': 'trigger',
    'data-state': isActive.value ? 'open' : 'closed',
  }

  if (!shared || isActive.value) {
    base['aria-controls'] = context.contentId.value
  }

  if (isNativeButtonTag.value) {
    base['type'] = customType ?? 'button'
    base['disabled'] = disabled
    if (customTabindex !== undefined) {
      base['tabindex'] = customTabindex
    }
  } else if (isComponentHost.value) {
    base['disabled'] = disabled
    if (customType !== undefined) {
      base['type'] = customType
    }
    if (customTabindex !== undefined) {
      base['tabindex'] = customTabindex
    }
  } else if (isLinkHost.value) {
    // No `aria-disabled` either: a disabled trigger only stops the card,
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

// Input of the last press on the trigger. Not reactive: only `focusin` reads it.
let lastPressType = ''

function handlePointerDown(event: PointerEvent): void {
  lastPressType = event.pointerType
}

/**
 * Whether a tap put this focus on a link. The tap already followed the link, so
 * a card would open over the view the person has just moved to. Keyboard focus
 * matches `:focus-visible`, however long ago the tap was.
 */
function isLinkTapFocus(): boolean {
  return (
    (lastPressType === 'touch' || lastPressType === 'pen') &&
    isRenderedLink(element.value) &&
    element.value?.matches(':focus-visible') === false
  )
}

function handlePointerEnter(event: PointerEvent): void {
  if (disabled) {
    return
  }
  invokeAttrHandler(attrs['onPointerenter'], event)
  if (event.defaultPrevented) {
    return
  }
  // A finger on a link is a tap, not hover, even when it outlasts `openDelay`.
  // A pen can hover, so it counts like a mouse.
  if (event.pointerType === 'touch' && isRenderedLink(element.value)) {
    return
  }
  if (shared) {
    shared.pointerEnter(sharedTrigger)
  } else {
    context.notifyTriggerPointerEnter()
  }
}

function handlePointerLeave(event: PointerEvent): void {
  invokeAttrHandler(attrs['onPointerleave'], event)
  if (event.defaultPrevented) {
    return
  }
  if (shared) {
    shared.pointerLeave(sharedTrigger)
  } else {
    context.notifyTriggerPointerLeave()
  }
}

function handleFocusIn(event: FocusEvent): void {
  if (disabled) {
    return
  }
  invokeAttrHandler(attrs['onFocusin'], event)
  if (event.defaultPrevented) {
    return
  }
  if (isLinkTapFocus()) {
    // Focus that came out of the card canceled its close, because the trigger
    // normally holds the card. This one does not, so report plain leaving.
    context.notifyContentFocusOut(null)
    return
  }
  if (shared) {
    shared.focusIn(sharedTrigger, event.relatedTarget)
  } else {
    context.notifyTriggerFocusIn()
  }
}

function handleFocusOut(event: FocusEvent): void {
  invokeAttrHandler(attrs['onFocusout'], event)
  if (event.defaultPrevented) {
    return
  }
  if (
    event.relatedTarget instanceof Node &&
    element.value?.contains(event.relatedTarget)
  ) {
    return
  }
  if (shared) {
    shared.focusOut(sharedTrigger, event.relatedTarget)
  } else {
    context.notifyTriggerFocusOut(event.relatedTarget)
  }
}

defineExpose<GhostHoverCardTriggerExposed>({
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
    @pointerdown="handlePointerDown"
    @focusin="handleFocusIn"
    @focusout="handleFocusOut"
  >
    <slot />
  </component>
</template>
