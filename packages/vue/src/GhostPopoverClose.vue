<script
  setup
  lang="ts"
  generic="TTarget extends GhostPopoverCloseElement = 'button'"
>
import { computed, inject, useAttrs, useTemplateRef } from 'vue'

import {
  watchEarlyCancellation,
  watchClickCancellation,
} from './click-cancellation'
import { disabledClickGuard } from './disabled-click-guard'
import type { GhostAsAttributes } from './ghost-host-attributes'
import {
  ghostPopoverContextKey,
  resolvePopoverHtmlElement,
  type GhostPopoverCloseElement,
  type GhostPopoverCloseExposed,
} from './ghost-popover'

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
    // `| GhostPopoverCloseElement` keeps `h(Component, props)` and `mount()`
    // working: relating this generic SFC to a non-generic function type can
    // infer a single member of the constraint, which then rejects the props.
    /** Tag name or component rendered for the close control. */
    // eslint-disable-next-line @typescript-eslint/no-duplicate-type-constituents -- see above
    as?: TTarget | GhostPopoverCloseElement
    /** Disables closing on click or keyboard activation. */
    disabled?: boolean
  } & /* @vue-ignore */ GhostAsAttributes<TTarget, 'button', 'as' | 'disabled'>
>()

const injected = inject(ghostPopoverContextKey)
if (!injected) {
  throw new Error('GhostPopoverClose must be used inside GhostPopover')
}
const context = injected

const attrs = useAttrs()
const hostRef = useTemplateRef('host')
const element = computed(() => resolvePopoverHtmlElement(hostRef.value))

const isNativeButtonTag = computed(() => as === 'button')
const isComponentHost = computed(() => typeof as !== 'string')

const closeAttrs = computed(() => {
  const rest: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(attrs)) {
    if (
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
    ...disabledClickGuard(disabled),
    'data-part': 'close',
  }

  if (isNativeButtonTag.value) {
    base['type'] = customType ?? 'button'
    base['disabled'] = disabled
  } else if (isComponentHost.value) {
    base['disabled'] = disabled
    if (customType !== undefined) {
      base['type'] = customType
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

function handleClick(event: MouseEvent): void {
  if (disabled) {
    event.preventDefault()
    event.stopImmediatePropagation()
    return
  }
  const isCancelled = watchClickCancellation(event, as)
  invokeAttrHandler(attrs['onClick'], event)
  if (!isCancelled()) {
    context.close()
  }
}

function handleKeydown(event: KeyboardEvent): void {
  if (!disabled) {
    invokeAttrHandler(attrs['onKeydown'], event)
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
  context.close()
}

defineExpose<GhostPopoverCloseExposed>({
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
    v-bind="closeAttrs"
    @vue:mounted="watchEarlyCancellation"
    @click="handleClick"
    @keydown="handleKeydown"
  >
    <slot />
  </component>
</template>
