<script
  setup
  lang="ts"
  generic="TTarget extends GhostMenubarTriggerElement = 'button'"
>
import {
  computed,
  inject,
  onUnmounted,
  shallowRef,
  useAttrs,
  useTemplateRef,
  watch,
} from 'vue'

import { disabledClickGuard } from './disabled-click-guard'
import type { GhostAsAttributes } from './ghost-host-attributes'
import {
  ghostMenubarContextKey,
  ghostMenubarMenuContextKey,
  resolveMenubarHtmlElement,
  type GhostMenubarTriggerElement,
  type GhostMenubarTriggerExposed,
} from './ghost-menubar'
import { invokeAttrHandler } from './invoke-attr-handler'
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
    // `| GhostMenubarTriggerElement` keeps `h(Component, props)` and `mount()`
    // working: relating this generic SFC to a non-generic function type can
    // infer a single member of the constraint, which then rejects the props.
    // eslint-disable-next-line @typescript-eslint/no-duplicate-type-constituents -- see above
    as?: TTarget | GhostMenubarTriggerElement
    disabled?: boolean
  } & /* @vue-ignore */ GhostAsAttributes<TTarget, 'button', 'as' | 'disabled'>
>()

const menuContext = inject(ghostMenubarMenuContextKey)
if (!menuContext) {
  throw new Error('GhostMenubarTrigger must be used inside GhostMenubarMenu')
}
const context = menuContext

const menubarContext = inject(ghostMenubarContextKey)
if (!menubarContext) {
  throw new Error('GhostMenubarTrigger must be used inside GhostMenubar')
}
const menubar = menubarContext

const attrs = useAttrs()
const hostRef = useTemplateRef('host')
const openedByHover = shallowRef(false)

const element = computed(() => resolveMenubarHtmlElement(hostRef.value))

const isNativeButtonTag = computed(() => as === 'button')
const isComponentHost = computed(() => typeof as !== 'string')

const triggerId = computed(() => {
  const custom = attrs['id']
  return typeof custom === 'string' && custom.length > 0
    ? custom
    : context.defaultTriggerId.value
})

// A replacement trigger registers before this one unmounts, and then owns the
// registration that names the open menu.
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

watch(
  element,
  (el) => {
    context.setTriggerElement(el)
  },
  { immediate: true, flush: 'post' },
)

watch(
  () => context.isOpen.value,
  (open) => {
    if (!open) {
      openedByHover.value = false
    }
  },
)

onUnmounted(() => {
  if (!owner.release('trigger')) {
    return
  }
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
    id: triggerId.value,
    role: customRole ?? 'menuitem',
    'aria-haspopup': 'menu',
    'aria-expanded': String(context.isOpen.value),
    'aria-controls': context.isOpen.value ? context.contentId.value : undefined,
    'data-part': 'trigger',
    'data-state': context.isOpen.value ? 'open' : 'closed',
  }

  const rovingTabIndex =
    customTabindex ??
    (element.value &&
    menubar.triggerTabStop.value &&
    menubar.triggerTabStop.value === element.value
      ? 0
      : -1)

  if (isNativeButtonTag.value) {
    base['type'] = customType ?? 'button'
    base['disabled'] = disabled
    if (!disabled) {
      base['tabindex'] = rovingTabIndex
    }
  } else if (isComponentHost.value) {
    base['disabled'] = disabled
    if (customType !== undefined) {
      base['type'] = customType
    }
  } else {
    base['tabindex'] = disabled ? undefined : rovingTabIndex
    if (disabled) {
      base['aria-disabled'] = 'true'
    }
  }

  return base
})

function handlePointerEnter(): void {
  if (disabled || !menubar.hasOpenMenu() || context.isOpen.value) {
    return
  }
  context.setFocusLastOnOpen(false)
  context.open()
  openedByHover.value = true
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
  if (openedByHover.value) {
    openedByHover.value = false
    return
  }
  if (element.value && document.activeElement !== element.value) {
    element.value.focus({ preventScroll: true })
  }
  if (menubar.hasOpenMenu() && !context.isOpen.value) {
    context.setFocusLastOnOpen(false)
    context.open()
    return
  }
  context.toggle()
}

function handleKeydown(event: KeyboardEvent): void {
  if (!disabled) {
    invokeAttrHandler(attrs['onKeydown'], event)
  }
  if (event.defaultPrevented) {
    return
  }
  if (disabled) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
    }
    return
  }

  const el = element.value
  // Alt, Control and Meta combinations are browser and system shortcuts.
  const horizontalKey =
    !event.altKey &&
    !event.ctrlKey &&
    !event.metaKey &&
    (event.key === 'ArrowLeft' ||
      event.key === 'ArrowRight' ||
      event.key === 'Home' ||
      event.key === 'End')

  if (el && horizontalKey) {
    event.preventDefault()
    if (
      context.isOpen.value &&
      (event.key === 'ArrowLeft' || event.key === 'ArrowRight')
    ) {
      menubar.openAdjacentMenu(el, event.key)
      return
    }
    if (context.isOpen.value) {
      context.close()
    }
    menubar.moveTriggerFocus(el, event.key)
    return
  }

  // Alt opens too, as on native popups. The others are browser shortcuts.
  if (
    !context.isOpen.value &&
    !event.ctrlKey &&
    !event.metaKey &&
    (event.key === 'ArrowDown' || event.key === 'ArrowUp')
  ) {
    event.preventDefault()
    context.setFocusLastOnOpen(event.key === 'ArrowUp')
    if (element.value && document.activeElement !== element.value) {
      element.value.focus({ preventScroll: true })
    }
    context.open()
    return
  }

  if (!context.isOpen.value && (event.key === 'Enter' || event.key === ' ')) {
    event.preventDefault()
    context.setFocusLastOnOpen(false)
    if (element.value && document.activeElement !== element.value) {
      element.value.focus({ preventScroll: true })
    }
    context.open()
    return
  }

  if (event.key !== 'Enter' && event.key !== ' ') {
    return
  }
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

defineExpose<GhostMenubarTriggerExposed>({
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
    @keydown="handleKeydown"
    @pointerenter="handlePointerEnter"
  >
    <slot />
  </component>
</template>
